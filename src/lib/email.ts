import { escapeHtml, formatPrice } from "@/lib/format";
import type { Order, OrderItem } from "@/db/schema";

type OrderStatusEmail = {
  orderNumber: string;
  customerName: string;
  email: string;
  orderStatus: string;
  trackingCarrier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
};

export async function sendOrderStatusEmail(order: OrderStatusEmail) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ORDER_EMAIL_FROM;
  if (!apiKey || !from) return false;

  const trackingText = [order.trackingCarrier, order.trackingNumber]
    .filter(Boolean)
    .join(" · ");
  const trackingHtml = order.trackingUrl
    ? `<p><a href="${escapeHtml(order.trackingUrl)}">Track your shipment</a></p>`
    : "";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [order.email],
      subject: `Order ${order.orderNumber}: ${order.orderStatus}`,
      text: [
        `Hello ${order.customerName},`,
        `Your order ${order.orderNumber} is now ${order.orderStatus}.`,
        trackingText ? `Tracking: ${trackingText}` : "",
        order.trackingUrl ? `Track it here: ${order.trackingUrl}` : "",
        "Thank you, NAADE",
      ]
        .filter(Boolean)
        .join("\n\n"),
      html: `<p>Hello ${escapeHtml(order.customerName)},</p><p>Your order <strong>${escapeHtml(order.orderNumber)}</strong> is now <strong>${escapeHtml(order.orderStatus)}</strong>.</p>${trackingText ? `<p>${escapeHtml(trackingText)}</p>` : ""}${trackingHtml}<p>Thank you,<br />NAADE</p>`,
    }),
  });

  if (!response.ok) {
    throw new Error(`Resend rejected order email (${response.status}).`);
  }
  return true;
}

export async function sendOrderConfirmationEmail(order: Order, items: OrderItem[]) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ORDER_EMAIL_FROM;
  if (!apiKey || !from) return false;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const confirmationUrl = `${siteUrl.replace(/\/$/, "")}/order-confirmation/${order.orderNumber}`;

  const itemsListText = items
    .map(
      (item) =>
        `- ${item.productName} (x${item.quantity}) [${item.isMadeToMeasure ? "Made to Measure" : item.size ? `Size: ${item.size}` : "Standard"}]: ${formatPrice(item.price * item.quantity)}`
    )
    .join("\n");

  const itemsListHtml = items
    .map(
      (item) =>
        `<tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #eee;">
            <strong>${escapeHtml(item.productName)}</strong> × ${item.quantity}<br/>
            <span style="font-size: 12px; color: #666;">
              ${item.isMadeToMeasure ? "Made to Measure" : item.size ? `Size: ${escapeHtml(item.size)}` : ""}
            </span>
          </td>
          <td style="padding: 8px 0; border-bottom: 1px solid #eee; text-align: right;">
            ${escapeHtml(formatPrice(item.price * item.quantity))}
          </td>
        </tr>`
    )
    .join("");

  const emailHtml = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #201d1a; line-height: 1.5;">
      <h1 style="font-size: 24px; font-weight: normal; margin-bottom: 8px;">Order Confirmed</h1>
      <p style="font-size: 15px; color: #555;">Hello ${escapeHtml(order.customerName)}, thank you for your order with NAADE.</p>
      
      <div style="margin: 24px 0; padding: 16px; background-color: #f6f3ee; border-radius: 4px;">
        <p style="margin: 0; font-size: 13px; text-transform: uppercase; letter-spacing: 0.1em; color: #777;">Order Number</p>
        <p style="margin: 4px 0 0 0; font-size: 18px; font-weight: bold;">${escapeHtml(order.orderNumber)}</p>
      </div>

      <table style="width: 100%; border-collapse: collapse; margin: 24px 0;">
        <thead>
          <tr style="text-align: left; font-size: 12px; text-transform: uppercase; color: #777; border-bottom: 1px solid #ccc;">
            <th style="padding-bottom: 8px;">Item</th>
            <th style="padding-bottom: 8px; text-align: right;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemsListHtml}
        </tbody>
        <tfoot>
          <tr>
            <td style="padding-top: 12px; font-size: 14px;">Subtotal</td>
            <td style="padding-top: 12px; text-align: right; font-size: 14px;">${escapeHtml(formatPrice(order.subtotal))}</td>
          </tr>
          <tr>
            <td style="padding-top: 4px; font-size: 14px;">Shipping</td>
            <td style="padding-top: 4px; text-align: right; font-size: 14px;">${order.shipping === 0 ? "Complimentary" : escapeHtml(formatPrice(order.shipping))}</td>
          </tr>
          <tr style="font-size: 16px; font-weight: bold;">
            <td style="padding-top: 12px; border-top: 1px solid #ccc;">Total Paid</td>
            <td style="padding-top: 12px; border-top: 1px solid #ccc; text-align: right;">${escapeHtml(formatPrice(order.total))}</td>
          </tr>
        </tfoot>
      </table>

      <div style="margin: 24px 0; padding-top: 16px; border-top: 1px solid #eee;">
        <h3 style="font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; color: #777; margin: 0 0 8px 0;">Delivery Address</h3>
        <p style="margin: 0; font-size: 14px;">
          ${escapeHtml(order.customerName)}<br/>
          ${escapeHtml(order.address)}, ${escapeHtml(order.city)}, ${escapeHtml(order.state)} ${escapeHtml(order.pincode)}<br/>
          Phone: ${escapeHtml(order.phone)}
        </p>
      </div>

      <p style="margin: 24px 0;">
        <a href="${escapeHtml(confirmationUrl)}" style="display: inline-block; background-color: #201d1a; color: #f6f3ee; padding: 12px 24px; text-decoration: none; font-size: 13px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.1em; border-radius: 2px;">View Order Online</a>
      </p>

      <p style="font-size: 13px; color: #777; margin-top: 36px; border-top: 1px solid #eee; padding-top: 16px;">
        NAADE &middot; Handwoven Ikat from Pochampally, Telangana, India.
      </p>
    </div>
  `;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [order.email],
      subject: `Order Confirmed: ${order.orderNumber}`,
      text: `Hello ${order.customerName},\n\nThank you for choosing NAADE. Your order ${order.orderNumber} has been received and confirmed.\n\nItems:\n${itemsListText}\n\nTotal Paid: ${formatPrice(order.total)}\n\nDelivery Address:\n${order.address}, ${order.city}, ${order.state} ${order.pincode}\n\nTrack your order online:\n${confirmationUrl}\n\nThank you,\nNAADE`,
      html: emailHtml,
    }),
  });

  return response.ok;
}

export async function sendAdminNewOrderAlert(order: Order, items: OrderItem[]) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ORDER_EMAIL_FROM;
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!apiKey || !from || !adminEmail) return false;

  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [adminEmail],
      subject: `[NEW ORDER] ${order.orderNumber} - ${formatPrice(order.total)} from ${order.customerName}`,
      text: `New paid order received!\n\nOrder: ${order.orderNumber}\nCustomer: ${order.customerName} (${order.email}, ${order.phone})\nTotal: ${formatPrice(order.total)}\nItems: ${count}\nCity: ${order.city}, ${order.state}`,
    }),
  });

  return response.ok;
}
