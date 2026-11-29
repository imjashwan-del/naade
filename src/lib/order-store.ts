import { getStore } from "@netlify/blobs";

const STORE_NAME = "store-orders";
const BLOB_KEY = "orders";

export interface StoredOrder {
  id: number;
  orderNumber: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  subtotal: number;
  shipping: number;
  total: number;
  paymentStatus: string;
  orderStatus: string;
  phonePeTransactionId?: string;
  items: any[];
  createdAt: string;
  updatedAt: string;
}

export async function getAllOrders(): Promise<StoredOrder[]> {
  try {
    const store = getStore(STORE_NAME);
    const data = (await store.get(BLOB_KEY, { type: "json" })) as StoredOrder[] | null;
    if (Array.isArray(data)) return data;
  } catch (err) {
    console.warn("Could not read orders from Blobs:", err);
  }
  return [];
}

export async function saveOrder(orderData: Partial<StoredOrder>): Promise<StoredOrder> {
  const all = await getAllOrders();
  const nextId = Date.now();
  const newOrder: StoredOrder = {
    id: nextId,
    orderNumber: orderData.orderNumber || `NAADE-${Date.now().toString(36).toUpperCase()}`,
    customerName: orderData.customerName || "Customer",
    email: orderData.email || "",
    phone: orderData.phone || "",
    address: orderData.address || "",
    city: orderData.city || "",
    state: orderData.state || "",
    pincode: orderData.pincode || "",
    subtotal: orderData.subtotal || 0,
    shipping: 0, // Free shipping
    total: orderData.total || orderData.subtotal || 0,
    paymentStatus: orderData.paymentStatus || "PENDING",
    orderStatus: orderData.orderStatus || "PENDING",
    phonePeTransactionId: orderData.phonePeTransactionId || "PENDING_GATEWAY",
    items: Array.isArray(orderData.items) ? orderData.items : [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const updated = [newOrder, ...all];
  try {
    const store = getStore(STORE_NAME);
    await store.setJSON(BLOB_KEY, updated);
  } catch (err) {
    console.error("Could not save order to Blobs:", err);
  }
  return newOrder;
}

export async function updateOrderStatus(orderNumber: string, status: { orderStatus?: string; paymentStatus?: string }): Promise<StoredOrder | null> {
  const all = await getAllOrders();
  const idx = all.findIndex((o) => o.orderNumber === orderNumber);
  if (idx === -1) return null;

  const updated: StoredOrder = {
    ...all[idx],
    ...status,
    updatedAt: new Date().toISOString(),
  };
  all[idx] = updated;

  try {
    const store = getStore(STORE_NAME);
    await store.setJSON(BLOB_KEY, all);
  } catch (err) {
    console.error("Could not update order in Blobs:", err);
  }
  return updated;
}

export async function deleteStoredOrder(idOrNumber: number | string): Promise<boolean> {
  const all = await getAllOrders();
  const filtered = all.filter((o) => {
    if (typeof idOrNumber === "number" || !isNaN(Number(idOrNumber))) {
      return o.id !== Number(idOrNumber) && o.orderNumber !== String(idOrNumber);
    }
    return o.orderNumber !== String(idOrNumber);
  });

  if (filtered.length === all.length) return false;

  try {
    const store = getStore(STORE_NAME);
    await store.setJSON(BLOB_KEY, filtered);
    return true;
  } catch (err) {
    console.error("Could not delete order from Blobs:", err);
    return false;
  }
}
