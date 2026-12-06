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
  courier_company_id?: string;
  courier_name?: string;
}

/**
 * Creates an adhoc shipment in Shiprocket when the admin marks an order "Ready"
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
    billing_pincode: params.pincode.replace(/\D/g, "").slice(0, 6) || "501505",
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
    weight: params.packageDetails?.weight || 0.6, // 600g standard jacket/shirt package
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
  return result;
}
