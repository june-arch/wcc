export type BookingAddOnInput = {
  addOnId: string | null;
  customName: string | null;
  price: number;
};

export function parseBookingAddOns(value: unknown): BookingAddOnInput[] | null {
  if (!Array.isArray(value)) return null;

  const items: BookingAddOnInput[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") return null;
    const input = item as { addOnId?: unknown; customName?: unknown; price?: unknown };
    const price = input.price;
    if (typeof price !== "number" || !Number.isSafeInteger(price) || price < 0 || price > 2_147_483_647) return null;

    const addOnId = typeof input.addOnId === "string" ? input.addOnId.trim() : "";
    const customName = typeof input.customName === "string" ? input.customName.trim() : "";
    if (Boolean(addOnId) === Boolean(customName) || customName.length > 120) return null;

    items.push({ addOnId: addOnId || null, customName: customName || null, price });
  }
  return items;
}
