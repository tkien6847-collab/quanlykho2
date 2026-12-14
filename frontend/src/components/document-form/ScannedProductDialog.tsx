/**
 * Popup xác nhận QR: hiển thị thông tin hàng/lô và cảnh báo sau khi đối chiếu với danh mục hệ thống.
 * Nút xác nhận gọi confirmScannedCode() trong useDocumentForm.ts để điền hoặc cộng dồn dòng hàng.
 */
import type { DocumentFormState } from "../../hooks/useDocumentForm";

// Phần giao diện được tách từ DocumentForm.tsx; dùng chung state với màn hình cha.
export default function ScannedProductDialog({ state }: { state: DocumentFormState }) {
  const {
    inbound,
    pendingScan,
    setPendingScan,
    matchedProduct,
    scannedCategory,
    confirmScannedCode,
  } = state;
  return (
    <>
      {pendingScan && (
        <div className="document-scan-confirm-backdrop">
          <section
            className="panel document-scan-confirm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="scan-confirm-title"
          >
            <div className="panel-heading">
              <div>
                <h2 id="scan-confirm-title">Xác nhận thông tin QR</h2>
              </div>
              <button type="button" className="text-button" onClick={() => setPendingScan(null)}>
                Đóng
              </button>
            </div>
            {(() => {
              const scannedProduct = matchedProduct(pendingScan.scanned.code);
              return (
                <div className="document-scan-summary">
                  <div>
                    <span>Mã hàng</span>
                    <strong>{pendingScan.scanned.code}</strong>
                  </div>
                  <div>
                    <span>Tên hàng</span>
                    <strong>
                      {scannedProduct?.tenHH ||
                        pendingScan.scanned.productName ||
                        "Chưa có tên trong mã QR"}
                    </strong>
                  </div>
                  <div>
                    <span>Danh mục</span>
                    <strong>
                      {scannedProduct?.tenDM ||
                        scannedCategory(pendingScan.scanned.category)?.tenDM ||
                        "Chưa xác định"}
                    </strong>
                  </div>
                  <div>
                    <span>Số lượng</span>
                    <strong>{pendingScan.scanned.quantity || "1"}</strong>
                  </div>
                  <div>
                    <span>Đơn giá</span>
                    <strong>{pendingScan.scanned.price || scannedProduct?.donGia || 0}</strong>
                  </div>
                  <div>
                    <span>Đơn vị</span>
                    <strong>{scannedProduct?.donViTinh || pendingScan.scanned.unit || "—"}</strong>
                  </div>
                  {inbound && (
                    <div>
                      <span>Ngày sản xuất</span>
                      <strong>{pendingScan.scanned.manufactured || "Không có"}</strong>
                    </div>
                  )}
                  {inbound && (
                    <div>
                      <span>Hạn sử dụng</span>
                      <strong>{pendingScan.scanned.expiry || "Không có"}</strong>
                    </div>
                  )}
                  {!inbound && pendingScan.scanned.customer && (
                    <div>
                      <span>Khách hàng từ QR</span>
                      <strong>{pendingScan.scanned.customer}</strong>
                    </div>
                  )}
                  {pendingScan.warnings.map((warning) => (
                    <p className="document-scan-warning" key={warning}>
                      {warning}
                    </p>
                  ))}
                </div>
              );
            })()}
            <div className="wms-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setPendingScan(null)}
              >
                Quét lại / Hủy
              </button>
              <button type="button" className="button button-primary" onClick={confirmScannedCode}>
                Xác nhận và điền
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
