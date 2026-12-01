export function formatPrice(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function formatStockLabel(quantity?: number | null): string {
  if (quantity === undefined || quantity === null || Number.isNaN(Number(quantity))) {
    return "";
  }
  const qty = Math.max(0, Math.round(Number(quantity)));
  if (qty === 0) return "Out of stock";
  if (qty === 1) return "Only 1 piece left";
  return `Only ${qty} pieces left`;
}

export function formatDate(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}
