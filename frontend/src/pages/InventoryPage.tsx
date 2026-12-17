/**
 * Màn hình hàng hóa: tìm theo tên/mã, lọc danh mục/tình trạng tồn và mở popup xem hoặc sửa hàng.
 * API/state/ảnh/cảnh báo: hooks/useInventoryPage.ts; các popup: components/inventory/.
 */
import type { Role } from "../types";
import EmptyState from "../components/EmptyState";
import { EXPIRY_WARNING_DAYS } from "../utils/inventoryAlerts";
import useInventoryPage from "../hooks/useInventoryPage";
import ProductFormDialog from "../components/inventory/ProductFormDialog";
import ProductDetailDialog from "../components/inventory/ProductDetailDialog";
import QRScanner from "../components/QRScanner";

export default function InventoryPage({ role }: { role: Role }) {
  const state = useInventoryPage({ role });
  const {
    products,
    categories,
    activeFilter,
    setActiveFilter,
    setCurrentPage,
    productQuery,
    setProductQuery,
    setProductSearch,
    skuQuery,
    setSkuQuery,
    setSkuSearch,
    scannerOpen,
    setScannerOpen,
    handleScannedCode,
    categoryFilter,
    setCategoryFilter,
    setSelectedProduct,
    showImport,
    setShowImport,
    excelFile,
    setExcelFile,
    importExcel,
    loading,
    saving,
    error,
    notice,
    startAdd,
    startEdit,
    toggleProductStatus,
    productStorageLocations,
    expiring,
    searchedProducts,
    filters,
    filteredProducts,
    pageCount,
    safePage,
    visibleProducts,
  } = state;
  return (
    <section className="workspace-page">
      {(error || notice) && (
        <div
          className={`alert ${error ? "alert-error" : "alert-success"}`}
          role={error ? "alert" : "status"}
        >
          {error || notice}
        </div>
      )}
      <section className="panel data-panel">
        <div className="panel-heading">
          <div>
            <h2>Danh sách hàng hóa</h2>
            <p>{loading ? "Đang tải..." : `${products.length} sản phẩm`}</p>
          </div>
          <div className="row-actions">
            {role !== "employee" && (
              <>
                <button type="button" className="button button-secondary" onClick={() => setShowImport(true)} disabled={saving}>
                  Nhập từ Excel
                </button>
                <button type="button" className="button button-secondary" onClick={startAdd} disabled={saving}>
                  + Thêm sản phẩm
                </button>
              </>
            )}
          </div>
        </div>
        <form
          className="inventory-search-toolbar"
          onSubmit={(event) => {
            event.preventDefault();
            setProductSearch(productQuery.trim());
            setSkuSearch(skuQuery.trim());
            setCurrentPage(1);
          }}
        >
          <div className="field">
            <label htmlFor="inventory-name-search">Tìm theo tên hàng hóa</label>
            <div className="inventory-search-name-row">
              <input
                id="inventory-name-search"
                type="search"
                value={productQuery}
                placeholder="Nhập tên hàng hóa"
                onChange={(event) => setProductQuery(event.target.value)}
              />
              <button
                type="button"
                className="inventory-qr-button"
                aria-label="Quét QR tìm hàng hóa"
                title="Quét QR tìm hàng hóa"
                disabled={loading}
                onClick={() => setScannerOpen(true)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 3h7v7H3zM5 5v3h3V5zM14 3h7v7h-7zM16 5v3h3V5zM3 14h7v7H3zM5 16v3h3v-3zM14 14h3v3h-3zM19 14h2v2h-2zM19 19h2v2h-2zM14 19h3v2h-3z" fill="currentColor" fillRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
          <label className="field">
            <span>Tìm theo mã</span>
            <input
              type="search"
              value={skuQuery}
              placeholder="Nhập mã"
              onChange={(event) => setSkuQuery(event.target.value)}
            />
          </label>
          <label className="field">
            <span>Lọc theo danh mục</span>
            <select
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">Tất cả danh mục</option>
              {categories.map((category) => (
                <option key={category.maDM} value={category.maDM}>
                  {category.tenDM}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="button button-primary">
            Tìm kiếm
          </button>
        </form>
        <div
          className="inventory-filter-list"
          role="group"
          aria-label="Lọc hàng hóa theo trạng thái hoạt động và tình trạng tồn kho"
        >
          {filters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              className={`inventory-filter inventory-filter-${filter.id}${activeFilter === filter.id ? " inventory-filter-active" : ""}`}
              aria-pressed={activeFilter === filter.id}
              onClick={() => {
                setActiveFilter(filter.id);
                setCurrentPage(1);
              }}
            >
              {filter.icon && (
                <span className="inventory-filter-icon" aria-hidden="true">
                  {filter.icon}
                </span>
              )}
              <span>{filter.label}</span>
              <strong>{loading ? "…" : filter.count}</strong>
            </button>
          ))}
        </div>
        <p className="inventory-filter-note">
          Sắp hết hàng: còn 1–5 sản phẩm · Sắp hết hạn: lô còn hàng hết hạn trong{" "}
          {EXPIRY_WARNING_DAYS} ngày hoặc đã hết hạn.
        </p>
        {loading ? (
          <div className="loading-state">Đang tải...</div>
        ) : products.length === 0 ? (
          <EmptyState message="Chưa có hàng hóa." />
        ) : filteredProducts.length === 0 ? (
          <EmptyState
            message={
              searchedProducts.length === 0
                ? "Không tìm thấy hàng hóa phù hợp với tên, mã SKU hoặc danh mục."
                : "Không có hàng hóa thuộc tình trạng đã chọn."
            }
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Tên hàng hóa</th>
                  <th>Đơn giá</th>
                  <th>Tồn kho</th>
                  <th>Tình trạng tồn</th>
                  <th>Danh mục</th>
                  <th>Vị trí</th>
                  <th>Trạng thái</th>
                  {role !== "employee" && <th>Thao tác</th>}
                </tr>
              </thead>
              <tbody>
                {visibleProducts.map((product) => {
                  const locations = productStorageLocations(product);
                  return (
                  <tr
                    key={product.maHH}
                    className="inventory-product-row"
                    tabIndex={0}
                    aria-label={`Xem chi tiết hàng hóa ${product.tenHH}`}
                    onClick={() => setSelectedProduct(product)}
                    onKeyDown={(event) => {
                      if (
                        event.target === event.currentTarget &&
                        (event.key === "Enter" || event.key === " ")
                      ) {
                        event.preventDefault();
                        setSelectedProduct(product);
                      }
                    }}
                  >
                    <td>{product.maHH}</td>
                    <td className="inventory-product-cell">
                      <span className="inventory-product-open">
                        {product.hinhAnh && (
                          <img
                            className="product-thumbnail"
                            src={product.hinhAnh}
                            alt=""
                            loading="lazy"
                          />
                        )}
                        <span>{product.tenHH}</span>
                      </span>
                    </td>
                    <td>{product.donGia}</td>
                    <td>{product.soLuongTon}</td>
                    <td>
                      <div className="inventory-status-list">
                        {product.soLuongTon === 0 ? (
                          <span className="inventory-status out">Hết hàng</span>
                        ) : product.soLuongTon <= 5 ? (
                          <span className="inventory-status low">Sắp hết hàng</span>
                        ) : null}
                        {product.maHH && expiring.has(product.maHH) && (
                          <span className="inventory-status expiry">Sắp hết hạn</span>
                        )}
                        {product.soLuongTon > 5 &&
                          !expiring.has(product.maHH ?? "") && (
                            <span className="inventory-status normal">Còn hàng</span>
                          )}
                      </div>
                    </td>
                    <td>{product.tenDM}</td>
                    <td>
                      <div className="inventory-location-list">
                        {locations.slice(0, 2).map((code) => <span key={code}>{code}</span>)}
                        {locations.length > 2 && <span>...</span>}
                        {locations.length === 0 && "Chưa có"}
                      </div>
                    </td>
                    <td>{product.trangThai}</td>
                    {role !== "employee" && (
                      <td>
                        <div className="row-actions">
                        <button
                          type="button"
                          className="category-edit-button"
                          title={`Sửa ${product.tenHH}`}
                          aria-label={`Sửa hàng hóa ${product.tenHH}`}
                          disabled={saving}
                          onClick={(event) => {
                            event.stopPropagation();
                            startEdit(product);
                          }}
                        >
                          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 20 4.5-1 10-10a2 2 0 0 0-3-3l-10 10L4 20Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="m14.5 7.5 3 3" fill="none" stroke="currentColor" strokeWidth="1.8"/></svg>
                        </button>
                        <button
                          type="button"
                          className={`text-button${product.trangThai === "Hoạt động" ? " text-danger" : ""}`}
                          disabled={saving}
                          onClick={(event) => {
                            event.stopPropagation();
                            void toggleProductStatus(product);
                          }}
                        >
                          {product.trangThai === "Hoạt động" ? "Ngừng hoạt động" : "Kích hoạt"}
                        </button>
                        </div>
                      </td>
                    )}
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {pageCount > 1 && (
          <div className="pagination">
            <button
              type="button"
              className="button button-secondary"
              disabled={safePage === 1}
              onClick={() => setCurrentPage((page) => page - 1)}
            >
              Trước
            </button>
            <span>
              Trang {safePage} / {pageCount}
            </span>
            <button
              type="button"
              className="button button-secondary"
              disabled={safePage === pageCount}
              onClick={() => setCurrentPage((page) => page + 1)}
            >
              Sau
            </button>
          </div>
        )}
      </section>
      <ProductDetailDialog state={state} />
      <ProductFormDialog state={state} />
      {scannerOpen && (
        <QRScanner onDetected={(raw) => { void handleScannedCode(raw); }} onClose={() => setScannerOpen(false)} />
      )}
      {showImport && (
        <div className="inventory-form-backdrop">
          <section className="panel form-panel inventory-form-panel" role="dialog" aria-modal="true" aria-labelledby="inventory-import-title">
            <div className="panel-heading">
              <h2 id="inventory-import-title">Nhập sản phẩm từ Excel</h2>
              <button type="button" className="text-button" disabled={saving} onClick={() => { setShowImport(false); setExcelFile(null); }}>Đóng</button>
            </div>
            <form onSubmit={(event) => void importExcel(event)}>
              <p>File .xlsx tối đa 50 MB, gồm 5 cột theo đúng thứ tự: <strong>Mã hàng hóa, Tên hàng hóa, Đơn vị tính, Đơn giá, Danh mục</strong>.</p>
              <p>Để trống mã hàng hóa nếu muốn hệ thống tự tạo. Tên danh mục phải có sẵn và đang hoạt động. Ảnh không bắt buộc; tồn kho ban đầu là 0.</p>
              <p><a href="/api/hang-hoa/mau-excel" download="mau-san-pham.xlsx">Tải file Excel mẫu</a></p>
              <label className="field">
                <span>Chọn file Excel *</span>
                <input type="file" accept=".xlsx" required onChange={(event) => setExcelFile(event.target.files?.[0] ?? null)} />
              </label>
              {error && <p className="alert alert-error" role="alert">{error}</p>}
              <div className="inventory-form-actions">
                <button type="button" className="button button-secondary" disabled={saving} onClick={() => { setShowImport(false); setExcelFile(null); }}>Hủy</button>
                <button type="submit" className="button button-primary" disabled={saving || !excelFile}>{saving ? "Đang nhập..." : "Nhập sản phẩm"}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
