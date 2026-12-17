/**
 * Bước xem lại phiếu nhập trước khi tạo: thông tin đối tác, ngày, ghi chú và phân bổ từng dòng hàng.
 * Đọc dữ liệu đã nhập từ state của useDocumentForm.ts.
 */
import type { DocumentFormState } from "../../hooks/useDocumentForm";

// Phần giao diện được tách từ DocumentForm.tsx; dùng chung state với màn hình cha.
export default function DocumentReviewStep({ state, creatorName }: { state: DocumentFormState; creatorName?: string }) {
  const { kind, date, note, rows, step, supplier, matchedProduct, partnerName, warehouse } = state;
  const total = rows.reduce((sum, row) => sum + Number(row.qty || 0) * Number(row.price || 0), 0);
  return (
    <>
      {step === "review" && (
        <div className="space-y-4">
          <h3 className="m-0 text-base font-semibold">Xem lại phiếu nhập</h3>
          <div className="grid gap-2 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <p className="m-0">
              <strong>Nghiệp vụ:</strong> {kind === "Nhà cung cấp" ? "Nhập hàng" : kind === "Chuyển kho" ? "Nhận từ kho nội bộ" : "Trả hàng"}
            </p>
            <p className="m-0">
              <strong>{kind === "Chuyển kho" ? "Địa chỉ kho nội bộ" : supplier ? "Nhà cung cấp" : "Khách hàng"}:</strong> {kind === "Chuyển kho" ? warehouse || "—" : partnerName || "—"}
            </p>
            <p className="m-0">
              <strong>Ngày:</strong> {date}
            </p>
            <p className="m-0">
              <strong>Ghi chú:</strong> {note || "—"}
            </p>
            <p className="m-0">
              <strong>Người gửi:</strong> {creatorName || "Đang tải..."}
            </p>
            <p className="m-0">
              <strong>Tổng tiền:</strong> {total.toLocaleString("vi-VN")} đ
            </p>
          </div>
          {rows.map((row, index) => {
            const item = matchedProduct(row.product);
            const locations = Object.entries(row.allocations).filter(
              ([, quantity]) => Number(quantity) > 0,
            );
            return (
              <section key={index} className="rounded-lg border border-slate-200 p-4">
                <h4 className="mb-2 mt-0 font-semibold">
                  {item?.tenHH ?? (row.productName || row.product)} · {row.qty} · Lô {row.lot}
                </h4>
                <p className="mb-3 mt-0 text-sm text-slate-600">
                  NSX: {row.manufactured || "Không có"} · HSD: {row.expiry || "Không có"}
                </p>
                <ul className="m-0 list-inside list-disc text-sm text-slate-700">
                  {locations.map(([code, quantity]) => (
                    <li key={code}>
                      {code}: {quantity} sản phẩm
                    </li>
                  ))}
                  {Number(row.qty) > locations.reduce((sum, [, quantity]) => sum + Number(quantity), 0) && (
                    <li>Chưa có vị trí: {Number(row.qty) - locations.reduce((sum, [, quantity]) => sum + Number(quantity), 0)} sản phẩm</li>
                  )}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
