// Bỏ dấu tiếng Việt, đổi đ thành d và chuẩn hóa chữ thường cho cả từ khóa lẫn dữ liệu tìm kiếm.
export function normalizeSearch(value: string) {
  return value
    .trim()
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d");
}
