/**
 * Popup chi tiết sản phẩm: thông tin hàng hóa, hình ảnh và vị trí tồn kho.
 * Dùng state từ useInventoryPage.ts; cho phép chuyển sang form chỉnh sửa.
 */
import { useEffect, useState } from "react";
import type { InventoryPageState } from "../../hooks/useInventoryPage";
import { apiRequest } from "../../services/api";
import type { ProductSupplier } from "../../types";

// Phần giao diện được tách từ InventoryPage.tsx; dùng chung state với màn hình cha.
export default function ProductDetailDialog({ state }: { state: InventoryPageState }) {
  const { selectedProduct, setSelectedProduct, startEdit, productStorageLocations, role } = state;
  const [suppliers, setSuppliers] = useState<ProductSupplier[]>([]);
  const [suppliersLoading, setSuppliersLoading] = useState(false);
  const [suppliersError, setSuppliersError] = useState("");

  useEffect(() => {
    const code = selectedProduct?.maHH;
    if (!code) {
      setSuppliers([]);
      setSuppliersError("");
      return;
    }
    const controller = new AbortController();
    setSuppliers([]);
    setSuppliersError("");
    setSuppliersLoading(true);
    void apiRequest<ProductSupplier[]>(`/api/hang-hoa/nha-cung-cap?${new URLSearchParams({ maHH: code })}`, {
      signal: controller.signal,
    }).then((items) => {
      if (!controller.signal.aborted) setSuppliers(items);
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) {
        setSuppliersError(cause instanceof Error ? cause.message : "Không tải được nhà cung cấp.");
      }
    }).finally(() => {
      if (!controller.signal.aborted) setSuppliersLoading(false);
    });
    return () => controller.abort();
  }, [selectedProduct?.maHH]);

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
                  <dt>Nhà cung cấp đang hoạt động</dt>
                  <dd className="inventory-supplier-list">
                    {suppliersLoading ? "Đang tải..." : suppliersError || (
                      suppliers.length ? suppliers.map((supplier) => (
                        <span key={supplier.maNCC}>
                          {supplier.tenNCC}{supplier.maNccCode ? ` (${supplier.maNccCode})` : ""}
                        </span>
                      )) : "Chưa có nhà cung cấp đang hoạt động"
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Trạng thái</dt>
                  <dd>{selectedProduct.trangThai}</dd>
                </div>
              </dl>
            </div>
            <div className="wms-actions">
              {role !== "employee" && (
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => startEdit(selectedProduct)}
                >
                  Sửa thông tin
                </button>
              )}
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
