/**
 * Popup tạo/sửa hàng hóa: thông tin cơ bản, danh mục, hình ảnh và nội dung QR.
 * State, kiểm tra ảnh và handler lưu multipart nằm trong hooks/useInventoryPage.ts.
 */
import type { InventoryPageState } from "../../hooks/useInventoryPage";

// Phần giao diện được tách từ InventoryPage.tsx; dùng chung state với màn hình cha.
export default function ProductFormDialog({ state }: { state: InventoryPageState }) {
  const {
    categories,
    values,
    setValues,
    qrValue,
    setQrValue,
    setQrScannerOpen,
    qrError,
    setQrError,
    imageFile,
    setImageFile,
    removeImage,
    setRemoveImage,
    imageInput,
    imageError,
    editingId,
    showForm,
    saving,
    resetForm,
    submit,
    existing,
    shownImage,
    originalCategoryName,
  } = state;
  return (
    <>
      {showForm && (
        <div className="inventory-form-backdrop">
          <section
            className="panel form-panel inventory-form-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="inventory-form-title"
            onKeyDown={(event) => {
              if (event.key === "Escape" && !saving) resetForm();
            }}
          >
            <div className="panel-heading">
              <div>
                <h2 id="inventory-form-title">
                  {editingId === null ? "Thêm sản phẩm" : "Cập nhật hàng hóa"}
                </h2>
              </div>
              <button type="button" className="text-button" disabled={saving} onClick={resetForm}>
                Đóng
              </button>
            </div>
            <form className="form-grid" onSubmit={(event) => void submit(event)}>
              <label className="field">
                <span>Mã hàng hóa (SKU)</span>
                <input
                  maxLength={128}
                  readOnly={editingId !== null}
                  placeholder="Ví dụ: MT-MTA (để trống để tự tạo)"
                  value={values.maHH}
                  onChange={(event) => setValues({ ...values, maHH: event.target.value })}
                />
              </label>
              <label className="field">
                <span>Tên hàng hóa *</span>
                <input
                  autoFocus
                  required
                  maxLength={100}
                  value={values.tenHH}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, tenHH: event.target.value }))
                  }
                />
              </label>
              <label className="field">
                <span>Đơn vị tính *</span>
                <select
                  required
                  value={values.donViTinh}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, donViTinh: event.target.value }))
                  }
                >
                  <option value="">Chọn đơn vị tính</option>
                  {[
                    "Cái",
                    "Chiếc",
                    "Bộ",
                    "Hộp",
                    "Thùng",
                    "Gói",
                    "Chai",
                    "Lít",
                    "Kg",
                    "Mét",
                    "Cuộn",
                  ].map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Đơn giá *</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={values.donGia}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, donGia: event.target.value }))
                  }
                />
              </label>
              <label className="field">
                <span>Danh mục *</span>
                <select
                  required
                  value={values.tenDM}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, tenDM: event.target.value }))
                  }
                >
                  <option value="">Chọn danh mục</option>
                  {originalCategoryName &&
                    !categories.some(({ tenDM }) => tenDM === originalCategoryName) && (
                      <option value={originalCategoryName}>
                        {originalCategoryName} — ngừng hoạt động
                      </option>
                    )}
                  {categories.map(({ maDM, tenDM }) => (
                    <option key={maDM} value={tenDM}>
                      {tenDM}
                    </option>
                  ))}
                </select>
              </label>
              <div className="field">
                <label htmlFor="product-image">Hình ảnh</label>
                <input
                  id="product-image"
                  type="file"
                  accept="image/jpeg,image/png,image/gif"
                  ref={imageInput}
                  disabled={saving}
                  aria-describedby="product-image-help"
                  aria-invalid={!!imageError}
                  onChange={(event) => {
                    setImageFile(event.target.files?.[0] ?? null);
                    setRemoveImage(false);
                  }}
                />
                <small id="product-image-help">
                  {imageError || "JPG, PNG hoặc GIF, tối đa 5 MB."}
                </small>
                {shownImage && (
                  <img className="product-preview" src={shownImage} alt="Ảnh hàng hóa" />
                )}
                {imageFile && (
                  <button
                    className="text-button"
                    type="button"
                    disabled={saving}
                    onClick={() => setImageFile(null)}
                  >
                    Bỏ tệp đã chọn
                  </button>
                )}
                {!imageFile && existing?.hinhAnh && (
                  <button
                    className="text-button"
                    type="button"
                    disabled={saving}
                    onClick={() => setRemoveImage(!removeImage)}
                  >
                    {removeImage ? "Giữ lại ảnh" : "Gỡ ảnh"}
                  </button>
                )}
              </div>
              <div className="field form-span">
                <label htmlFor="product-qr">Mã QR (không bắt buộc)</label>
                <textarea
                  id="product-qr"
                  rows={3}
                  maxLength={700}
                  value={qrValue}
                  disabled={saving}
                  aria-invalid={Boolean(qrError)}
                  placeholder="Quét QR hoặc dán nội dung mã vào đây"
                  onChange={(event) => {
                    setQrValue(event.target.value);
                    setQrError("");
                  }}
                />
                <small>
                  {qrError || "Mã QR sẽ được lưu cùng sản phẩm và hiển thị trong popup chi tiết."}
                </small>
                <div className="row-actions">
                  <button
                    type="button"
                    className="button button-secondary"
                    disabled={saving}
                    onClick={() => {
                      setQrError("");
                      setQrScannerOpen(true);
                    }}
                  >
                    Quét QR
                  </button>
                  {qrValue && (
                    <button
                      type="button"
                      className="text-button"
                      disabled={saving}
                      onClick={() => {
                        setQrValue("");
                        setQrError("");
                      }}
                    >
                      Bỏ mã QR
                    </button>
                  )}
                </div>
              </div>
              <div className="form-span inventory-form-actions">
                <button
                  type="button"
                  className="button button-secondary"
                  disabled={saving}
                  onClick={resetForm}
                >
                  Hủy
                </button>
                <button
                  className="button button-primary"
                  disabled={saving || !!imageError || !!qrError || qrValue.length > 700}
                >
                  {saving ? "Đang lưu..." : editingId === null ? "Thêm sản phẩm" : "Lưu thay đổi"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
