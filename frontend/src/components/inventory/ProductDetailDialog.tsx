/**
 * Popup chi tiết sản phẩm: thông tin hàng hóa, hình ảnh và mã QR đã lưu.
 * Dùng state từ useInventoryPage.ts; cho phép chuyển sang form chỉnh sửa.
 */
import { QRCodeSVG } from "qrcode.react";
import type { InventoryPageState } from "../../hooks/useInventoryPage";

// Phần giao diện được tách từ InventoryPage.tsx; dùng chung state với màn hình cha.
export default function ProductDetailDialog({ state }: { state: InventoryPageState }) {
  const { selectedProduct, setSelectedProduct, startEdit, productStorageLocations } = state;
  return (
    <>
      {selectedProduct && (
        <div
          className="inventory-form-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedProduct(null);
          }}
        >
          <section
            className="panel inventory-detail-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="inventory-detail-title"
          >
            <div className="panel-heading">
              <div>
                <h2 id="inventory-detail-title">Chi tiết hàng hóa</h2>
              </div>
              <button
                type="button"
                className="text-button"
                onClick={() => setSelectedProduct(null)}
              >
                Đóng
              </button>
            </div>
            <div className="inventory-detail-content">
              {selectedProduct.hinhAnh ? (
                <img
                  className="inventory-detail-image"
                  src={selectedProduct.hinhAnh}
                  alt={`Ảnh ${selectedProduct.tenHH}`}
                />
              ) : (
                <div className="inventory-detail-image inventory-detail-image-empty">
                  Chưa có hình ảnh
                </div>
              )}
              <dl className="inventory-detail-fields">
                <div>
                  <dt>Tên hàng hóa</dt>
                  <dd>{selectedProduct.tenHH}</dd>
                </div>
                <div>
                  <dt>Mã hàng hóa</dt>
                  <dd>{selectedProduct.maHH || "—"}</dd>
                </div>
                <div>
                  <dt>Danh mục</dt>
                  <dd>{selectedProduct.tenDM || "—"}</dd>
                </div>
                <div>
                  <dt>Đơn vị tính</dt>
                  <dd>{selectedProduct.donViTinh || "—"}</dd>
                </div>
                <div>
                  <dt>Đơn giá</dt>
                  <dd>{selectedProduct.donGia}</dd>
                </div>
                <div>
                  <dt>Tồn kho</dt>
                  <dd>{selectedProduct.soLuongTon}</dd>
                </div>
                <div>
                  <dt>Vị trí</dt>
                  <dd className="inventory-location-list">{productStorageLocations(selectedProduct).map((code) => <span key={code}>{code}</span>)}{productStorageLocations(selectedProduct).length === 0 && "—"}</dd>
                </div>
                <div>
                  <dt>Trạng thái</dt>
                  <dd>{selectedProduct.trangThai}</dd>
                </div>
              </dl>
            </div>
            {selectedProduct.maQR && (
              <section className="inventory-detail-qr">
                <h3>QR đã lưu</h3>
                <QRCodeSVG value={selectedProduct.maQR} size={256} level="M" includeMargin />
                <details>
                  <summary>Xem nội dung QR</summary>
                  <code>{selectedProduct.maQR}</code>
                </details>
              </section>
            )}
            <div className="wms-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => startEdit(selectedProduct)}
              >
                Sửa thông tin
              </button>
              <button
                type="button"
                className="button button-primary"
                onClick={() => setSelectedProduct(null)}
              >
                Đóng
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
