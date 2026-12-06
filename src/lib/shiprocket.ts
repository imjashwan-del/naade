/**
 * Shiprocket Logistics Integration
 * API Documentation: https://apiv2.shiprocket.in/
 */

const DEFAULT_SHIPROCKET_EMAIL = process.env.SHIPROCKET_EMAIL || "";
const DEFAULT_SHIPROCKET_PASSWORD = process.env.SHIPROCKET_PASSWORD || "";
const DEFAULT_SHIPROCKET_PICKUP_LOCATION =
  process.env.SHIPROCKET_PICKUP_LOCATION || "stitching home";

export interface ShiprocketCredentials {
  email?: string;
  password?: string;
}

export function isShiprocketConfigured(): boolean {
  return Boolean(
    (process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD) ||
    (DEFAULT_SHIPROCKET_EMAIL && DEFAULT_SHIPROCKET_PASSWORD)
  );
}

let cachedToken: { token: string; expiresAt: number } | null = null;

/**
 * Obtain or reuse cached Shiprocket JWT token
 */
export async function getShiprocketToken(): Promise<string> {
  const email =
    process.env.SHIPROCKET_EMAIL ||
    process.env.SHIPROCKET_API_EMAIL ||
    DEFAULT_SHIPROCKET_EMAIL;
  const password =
    process.env.SHIPROCKET_PASSWORD ||
    process.env.SHIPROCKET_API_PASSWORD ||
    DEFAULT_SHIPROCKET_PASSWORD;

  // Token valid for 10 days; refresh if within 1 hour of expiry
  const now = Date.now();
  if (cachedToken && cachedToken.expiresAt - now > 3600 * 1000) {
    return cachedToken.token;
  }

  const res = await fetch("https://apiv2.shiprocket.in/v1/external/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Shiprocket authentication failed (${res.status}): ${errorText}`);
  }

  const data = (await res.json()) as { token: string };
  if (!data?.token) {
    throw new Error("Shiprocket login succeeded but no token was returned.");
  }

  // Cache token for 9 days (Shiprocket tokens typically last 10 days)
  cachedToken = {
    token: data.token,
    expiresAt: now + 9 * 24 * 3600 * 1000,
  };

  return data.token;
}

export interface ShiprocketOrderItem {
  name: string;
  sku: string;
  units: number;
  selling_price: number;
  discount?: number;
  tax?: number;
  hsn?: string | number;
}

export interface CreateShiprocketOrderParams {
  orderNumber: string;
  orderDate?: Date | string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  subtotal: number;
  total: number;
  paymentStatus: string;
  items: Array<{
    productName: string;
    productCode?: string | null;
    quantity: number;
    price: number;
    size?: string | null;
  }>;
  packageDetails?: {
    length?: number;
    breadth?: number;
    height?: number;
    weight?: number; // in kg
  };
}

export interface ShiprocketOrderResult {
  order_id: number | string;
  shipment_id: number | string;
  status: string;
  status_code: number;
  onboarding_completed_now_print_invoice?: boolean;
  awb_code?: string;
  courier_company_id?: string | number;
  courier_name?: string;
  selected_rate?: number;
  is_surface?: boolean;
  awb_warning?: string;
}

export interface ShiprocketCourierQuote {
  courier_company_id: number;
  courier_name: string;
  is_surface?: boolean;
  mode?: number;
  rate: number;
  freight_charge?: number;
  blocked?: number;
  etd?: string;
}

/**
 * Look up the registered pickup pincode for the configured pickup location.
 */
async function getPickupPostcode(
  token: string,
  pickupLocation: string,
): Promise<string> {
  try {
    const res = await fetch(
      "https://apiv2.shiprocket.in/v1/external/settings/company/pickup",
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (res.ok) {
      const data = await res.json();
      const addrs = (data?.data?.shipping_address || []) as Array<{
        pickup_location?: string;
        pin_code?: string | number;
        status?: number;
      }>;
      const matched =
        addrs.find(
          (a) =>
            (a.pickup_location || "").trim().toLowerCase() ===
            pickupLocation.trim().toLowerCase(),
        ) || addrs.find((a) => Number(a.status) === 1);
      if (matched?.pin_code) {
        return String(matched.pin_code).replace(/\D/g, "").slice(0, 6);
      }
    }
  } catch {
    // Fallback below
  }
  return "508210"; // stitching home default pincode
}

/**
 * Queries Shiprocket serviceability and chooses the lowest-rate Surface courier.
 */
export async function selectCheapestSurfaceCourier(params: {
  token: string;
  pickupLocation: string;
  deliveryPostcode: string;
  weight: number;
  orderId?: number | string;
  cod?: boolean;
}): Promise<{
  courier: ShiprocketCourierQuote;
  isSurface: boolean;
  surfaceCount: number;
} | null> {
  const pickupPostcode = await getPickupPostcode(
    params.token,
    params.pickupLocation,
  );
  const qs = new URLSearchParams({
    pickup_postcode: pickupPostcode,
    delivery_postcode: params.deliveryPostcode,
    weight: String(Math.max(0.1, params.weight || 0.6)),
    cod: params.cod ? "1" : "0",
  });
  if (params.orderId) {
    qs.set("order_id", String(params.orderId));
  }

  const res = await fetch(
    `https://apiv2.shiprocket.in/v1/external/courier/serviceability/?${qs}`,
    {
      headers: { Authorization: `Bearer ${params.token}` },
    },
  );
  if (!res.ok) return null;

  const json = await res.json();
  const rawList = (json?.data?.available_courier_companies ||
    []) as ShiprocketCourierQuote[];
  const eligible = rawList.filter(
    (c) =>
      (!c.blocked || Number(c.blocked) === 0) &&
      typeof Number(c.rate) === "number" &&
      !Number.isNaN(Number(c.rate)) &&
      Number(c.rate) > 0,
  );
  if (eligible.length === 0) return null;

  const isSurfaceCourier = (c: ShiprocketCourierQuote) =>
    c.is_surface === true ||
    Number(c.mode) === 0 ||
    String(c.courier_name || "").toLowerCase().includes("surface");

  const surfaceCouriers = eligible
    .filter(isSurfaceCourier)
    .sort((a, b) => Number(a.rate) - Number(b.rate));

  if (surfaceCouriers.length > 0) {
    return {
      courier: surfaceCouriers[0],
      isSurface: true,
      surfaceCount: surfaceCouriers.length,
    };
  }

  const fallbackSorted = [...eligible].sort(
    (a, b) => Number(a.rate) - Number(b.rate),
  );
  return {
    courier: fallbackSorted[0],
    isSurface: false,
    surfaceCount: 0,
  };
}

async function assignShiprocketAwb(
  token: string,
  shipmentId: number | string,
  courierId: number,
): Promise<{
  awb_code?: string;
  courier_company_id?: number | string;
  courier_name?: string;
  warning?: string;
}> {
  const res = await fetch(
    "https://apiv2.shiprocket.in/v1/external/courier/assign/awb",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        shipment_id: shipmentId,
        courier_id: courierId,
      }),
    },
  );
  const data = await res.json().catch(() => null);
  const awbData = data?.response?.data;
  if (res.ok && awbData?.awb_code) {
    return {
      awb_code: String(awbData.awb_code),
      courier_company_id: awbData.courier_company_id ?? courierId,
      courier_name: awbData.courier_name,
    };
  }
  return {
    warning:
      data?.message ||
      data?.response?.data?.awb_assign_error ||
      `AWB assignment returned status ${res.status}`,
  };
}

/**
 * Creates an adhoc shipment in Shiprocket and assigns the cheapest Surface courier when available.
 */
export async function createShiprocketOrder(
  params: CreateShiprocketOrderParams
): Promise<ShiprocketOrderResult> {
  const token = await getShiprocketToken();

  // Format date as "YYYY-MM-DD HH:mm"
  const dateObj = params.orderDate ? new Date(params.orderDate) : new Date();
  const dateFormatted = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, "0")}-${String(dateObj.getDate()).padStart(2, "0")} ${String(dateObj.getHours()).padStart(2, "0")}:${String(dateObj.getMinutes()).padStart(2, "0")}`;

  // Sanitize name into first & last name
  const nameParts = params.customerName.trim().split(/\s+/);
  const firstName = nameParts[0] || "Customer";
  const lastName = nameParts.slice(1).join(" ") || "";

  // Clean phone: 10 digits
  const cleanPhone = params.phone.replace(/\D/g, "").slice(-10) || "8555909550";

  // Build order items
  const orderItems: ShiprocketOrderItem[] = params.items.map((item, idx) => ({
    name: item.size ? `${item.productName} (${item.size})` : item.productName,
    sku: item.productCode || `SKU-${idx + 1}`,
    units: Math.max(1, Number(item.quantity) || 1),
    selling_price: Math.max(1, Number(item.price) || 1),
    discount: 0,
    tax: 0,
    hsn: 6203, // Handwoven cotton garments HSN
  }));

  const pickupLocation =
    process.env.SHIPROCKET_PICKUP_LOCATION || DEFAULT_SHIPROCKET_PICKUP_LOCATION;
  const deliveryPincode =
    params.pincode.replace(/\D/g, "").slice(0, 6) || "508210";
  const packageWeight = params.packageDetails?.weight || 0.6;

  const payload = {
    order_id: params.orderNumber,
    order_date: dateFormatted,
    pickup_location: pickupLocation,
    channel_id: "",
    comment: "NAADE Handloom Ikat Order — Ready for Dispatch",
    billing_customer_name: firstName,
    billing_last_name: lastName,
    billing_address: params.address,
    billing_address_2: "",
    billing_city: params.city,
    billing_pincode: deliveryPincode,
    billing_state: params.state,
    billing_country: "India",
    billing_email: params.email || "orders@naade.shop",
    billing_phone: cleanPhone,
    shipping_is_billing: true,
    order_items: orderItems,
    payment_method: params.paymentStatus === "PAID" ? "Prepaid" : "Prepaid",
    shipping_charges: 0,
    giftwrap_charges: 0,
    transaction_charges: 0,
    total_discount: 0,
    sub_total: Math.max(1, params.total || params.subtotal || 1),
    length: params.packageDetails?.length || 15,
    breadth: params.packageDetails?.breadth || 12,
    height: params.packageDetails?.height || 4,
    weight: packageWeight,
  };

  const res = await fetch("https://apiv2.shiprocket.in/v1/external/orders/create/adhoc", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Shiprocket order creation failed (${res.status}): ${errorText}`);
  }

  const result = (await res.json()) as ShiprocketOrderResult;

  // Automatically pick the least-priced Surface courier and assign AWB if serviceable
  if (result?.shipment_id) {
    try {
      const quote = await selectCheapestSurfaceCourier({
        token,
        pickupLocation,
        deliveryPostcode: deliveryPincode,
        weight: packageWeight,
        orderId: result.order_id,
        cod: false,
      });

      if (quote?.courier) {
        result.courier_company_id = quote.courier.courier_company_id;
        result.courier_name = quote.courier.courier_name;
        result.selected_rate = quote.courier.rate;
        result.is_surface = quote.isSurface;

        if (!result.awb_code) {
          const awbResult = await assignShiprocketAwb(
            token,
            result.shipment_id,
            quote.courier.courier_company_id,
          );
          if (awbResult.awb_code) {
            result.awb_code = awbResult.awb_code;
            result.courier_name = awbResult.courier_name || result.courier_name;
          } else if (awbResult.warning) {
            result.awb_warning = awbResult.warning;
          }
        }
      }
    } catch (surfaceErr) {
      result.awb_warning =
        surfaceErr instanceof Error ? surfaceErr.message : "Surface courier lookup skipped";
    }
  }

  return result;
}
