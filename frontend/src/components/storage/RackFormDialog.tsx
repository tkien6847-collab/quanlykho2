/**
 * Popup tạo/sửa kệ: mã kệ, số tầng, số ô mỗi tầng, sức chứa và danh mục cho phép.
 * Dùng state và handler saveRack của hooks/useStoragePage.ts.
 */
import type { StoragePageState } from "../../hooks/useStoragePage";

// Phần giao diện được tách từ StoragePage.tsx; dùng chung state với màn hình cha.
export default function RackFormDialog({ state }: { state: StoragePageState }) {
  const {
    categories,
    saving,
    rackFormOpen,
    setRackFormOpen,
    newRack,
    setNewRack,
    editingRack,
    setEditingRack,
    saveRack,
  } = state;
  return (
    <>
      {rackFormOpen && (
        <div
          className="modal-backdrop storage-rack-modal-backdrop"
          onMouseDown={(event) => {
            if (!saving && event.target === event.currentTarget) {
              setRackFormOpen(false);
              setEditingRack(null);
            }
          }}
        >
          <section
            className="details-modal storage-rack-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="storage-rack-title"
          >
            <div className="panel-heading">
              <div>
                <h2 id="storage-rack-title">
                  {editingRack ? `Sửa kệ ${editingRack}` : "Thêm kệ lưu trữ"}
                </h2>
              </div>
              <button
                type="button"
                className="text-button"
                disabled={saving}
                onClick={() => {
                  setRackFormOpen(false);
                  setEditingRack(null);
                }}
              >
                Đóng
              </button>
            </div>
            <form
              className="storage-rack-form"
              onSubmit={(event) => {
                event.preventDefault();
                void saveRack();
              }}
            >
              <label className="field">
                <span>Mã kệ *</span>
                <input
                  required
                  maxLength={20}
                  pattern="[A-Za-z0-9]+"
                  placeholder="Ví dụ: A1"
                  value={newRack.maKe}
                  readOnly={!!editingRack}
                  onChange={(event) =>
                    setNewRack((current) => ({ ...current, maKe: event.target.value }))
                  }
                />
              </label>
              <div className="storage-rack-form-grid">
                <label className="field">
                  <span>Số tầng *</span>
                  <input
                    required
                    type="number"
                    min={1}
                    max={50}
                    step={1}
                    value={newRack.soTang}
                    onChange={(event) =>
                      setNewRack((current) => ({ ...current, soTang: event.target.value }))
                    }
                  />
                </label>
                <label className="field">
                  <span>Số ô mỗi tầng *</span>
                  <input
                    required
                    type="number"
                    min={1}
                    max={50}
                    step={1}
                    value={newRack.soOViTang}
                    onChange={(event) =>
                      setNewRack((current) => ({ ...current, soOViTang: event.target.value }))
                    }
                  />
                </label>
              </div>
              <label className="field">
                <span>Sức chứa tối đa mỗi ô *</span>
                <input
                  required
                  type="number"
                  min={1}
                  max={100000}
                  step={1}
                  value={newRack.sucChuaMoiO}
                  onChange={(event) =>
                    setNewRack((current) => ({ ...current, sucChuaMoiO: event.target.value }))
                  }
                />
              </label>
              <fieldset className="storage-category-field">
                <legend>Danh mục hàng hóa được phép lưu trữ</legend>
                <div className="storage-category-options">
                  {categories.map((category) => (
                    <label key={category.maDM} className="storage-category-option">
                      <input
                        type="checkbox"
                        checked={newRack.danhMucChoPhep.includes(category.maDM)}
                        onChange={(event) =>
                          setNewRack((current) => ({
                            ...current,
                            danhMucChoPhep: event.target.checked
                              ? [...current.danhMucChoPhep, category.maDM]
                              : current.danhMucChoPhep.filter((id) => id !== category.maDM),
                          }))
                        }
                      />
                      <span>{category.tenDM}</span>
                    </label>
                  ))}
                  {!categories.length && (
                    <small>
                      Chưa có danh mục hoạt động. Để trống đồng nghĩa kệ nhận mọi danh mục.
                    </small>
                  )}
                </div>
                <small>Không chọn danh mục nào nghĩa là kệ nhận mọi danh mục.</small>
              </fieldset>
              {editingRack && (
                <small className="storage-edit-note">
                  Không thể giảm kích thước nếu các ô bị bỏ đang chứa hàng. Danh mục cũng không thể
                  đổi theo cách làm sai điều kiện lưu trữ của hàng hiện có.
                </small>
              )}
              <div className="storage-rack-summary">
                <strong>{(Number(newRack.soTang) || 0) * (Number(newRack.soOViTang) || 0)}</strong>
                <span>ô</span>
                <strong>
                  {(Number(newRack.soTang) || 0) *
                    (Number(newRack.soOViTang) || 0) *
                    (Number(newRack.sucChuaMoiO) || 0)}
                </strong>
                <span>sản phẩm sức chứa</span>
              </div>
              <div className="wms-actions">
                <button
                  type="button"
                  className="button button-secondary"
                  disabled={saving}
                  onClick={() => {
                    setRackFormOpen(false);
                    setEditingRack(null);
                  }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={saving || !newRack.maKe.trim()}
                >
                  {saving ? "Đang lưu..." : editingRack ? "Lưu thay đổi" : "Tạo kệ"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
