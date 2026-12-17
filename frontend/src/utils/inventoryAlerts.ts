import type { StockLot, Product } from "../types";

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

export type InventoryFilter = "all" | "enabled" | "disabled" | "in" | "low" | "expiry" | "out";

// Gom cảnh báo theo mã hàng để một sản phẩm có nhiều lô chỉ được tính một lần trong mỗi nhóm.
export function inventoryAlertSets(lots: StockLot[]) {
  const expiryLimit = expiryWarningLimit(vietnamToday());
  const expiring = new Set(
    lots
      .filter((lot) => lot.conLai > 0 && lot.hanSuDung !== null && lot.hanSuDung <= expiryLimit)
      .map((lot) => lot.maHH),
  );
  return { expiring };
}
