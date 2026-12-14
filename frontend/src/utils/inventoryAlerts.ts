import type { StockLot, Product, StorageSlot } from "../types";

export const EXPIRY_WARNING_DAYS = 7;

// Dùng ngày tại Việt Nam để cảnh báo hạn dùng không lệch theo múi giờ thiết bị.
export function vietnamToday() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function expiryWarningLimit(today: string) {
  const deadline = new Date(`${today}T00:00:00Z`);
  deadline.setUTCDate(deadline.getUTCDate() + EXPIRY_WARNING_DAYS);
  return deadline.toISOString().slice(0, 10);
}

export function countInventoryWarnings(products: Product[], lots: StockLot[], today: string) {
  const expiryLimit = expiryWarningLimit(today);
  const expiringProducts = new Set(
    lots
      .filter((lot) => lot.conLai > 0 && lot.hanSuDung !== null && lot.hanSuDung <= expiryLimit)
      .map((lot) => lot.maHH),
  );
  return products.filter(
    (product) =>
      product.soLuongTon <= 5 || (product.maHH !== undefined && expiringProducts.has(product.maHH)),
  ).length;
}

export type InventoryFilter = "all" | "low" | "expiry" | "over" | "out";

// Gom cảnh báo theo mã hàng để một sản phẩm có nhiều lô chỉ được tính một lần trong mỗi nhóm.
export function inventoryAlertSets(
  products: Product[],
  lots: StockLot[],
  locations: StorageSlot[],
) {
  const expiryLimit = expiryWarningLimit(vietnamToday());
  const expiring = new Set(
    lots
      .filter((lot) => lot.conLai > 0 && lot.hanSuDung !== null && lot.hanSuDung <= expiryLimit)
      .map((lot) => lot.maHH),
  );
  const slotQuantity = new Map<string, number>();
  const slotProducts = new Map<string, Set<string>>();
  const trackedQuantity = new Map<string, number>();
  const addToSlot = (code: string, productId: string, quantity: number) => {
    const slot = code.toLocaleUpperCase("vi");
    slotQuantity.set(slot, (slotQuantity.get(slot) ?? 0) + quantity);
    if (!slotProducts.has(slot)) slotProducts.set(slot, new Set());
    slotProducts.get(slot)!.add(productId);
  };
  for (const lot of lots) {
    if (lot.conLai <= 0) continue;
    trackedQuantity.set(lot.maHH, (trackedQuantity.get(lot.maHH) ?? 0) + lot.conLai);
    if (lot.viTri) addToSlot(lot.viTri, lot.maHH, lot.conLai);
  }
  for (const product of products) {
    if (!product.maHH || !product.viTriKe) continue;
    const untracked = Math.max(0, product.soLuongTon - (trackedQuantity.get(product.maHH) ?? 0));
    if (untracked > 0) addToSlot(product.viTriKe, product.maHH, untracked);
  }
  const overCapacity = new Set<string>();
  for (const location of locations) {
    const code = location.maViTriCode.toLocaleUpperCase("vi");
    if ((slotQuantity.get(code) ?? 0) > location.sucChua) {
      slotProducts.get(code)?.forEach((productId) => overCapacity.add(productId));
    }
  }
  return { expiring, overCapacity };
}
