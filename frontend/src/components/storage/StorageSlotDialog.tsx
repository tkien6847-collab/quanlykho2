/**
 * Popup chi tiết ô lưu trữ: danh sách hàng tại ô đã chọn và lựa chọn vị trí chuyển đến.
 * Dùng state/handler từ useStoragePage.ts; canManage điều khiển thao tác quản lý trên giao diện.
 */
import EmptyState from "../EmptyState";
import type { StoragePageState } from "../../hooks/useStoragePage";

// Phần giao diện được tách từ StoragePage.tsx; dùng chung state với màn hình cha.
export default function StorageSlotDialog({ state }: { state: StoragePageState }) {
  const {
    canManage,
    slots,
    products,
    setSelectedSlotCode,
    destination,
    setDestination,
    moveQuantity,
    setMoveQuantity,
    saving,
    error,
    notice,
    selectedSlot,
    slotProducts,
    moveProduct,
  } = state;
  return (
    <>
      {selectedSlot && (
        <div
          className="modal-backdrop storage-slot-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedSlotCode(null);
              setDestination("");
              setMoveQuantity("");
            }
          }}
        >
          <section
            className="details-modal storage-details storage-slot-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="storage-slot-title"
          >
            <div className="panel-heading">
              <div>
                <h2 id="storage-slot-title">Chi tiết ô vị trí: {selectedSlot.maViTriCode}</h2>
                <p>
                  Khu {selectedSlot.khuVuc} · tầng {selectedSlot.tang} · ô {selectedSlot.viTriO} ·
                  sức chứa {selectedSlot.sucChua}
                </p>
              </div>
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setSelectedSlotCode(null);
                  setDestination("");
                  setMoveQuantity("");
                }}
              >
                Đóng
              </button>
            </div>
            {(error || notice) && <div className={`alert ${error ? "alert-error" : "alert-success"}`} role={error ? "alert" : "status"}>{error || notice}</div>}
            {slotProducts.length ? (
              <>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Mã hàng</th>
                        <th>Tên hàng hóa</th>
                        <th>Số lượng</th>
                        <th>Danh mục</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slotProducts.map((product) => (
                        <tr key={product.maHH}>
                          <td>#{product.maHH}</td>
                          <td>{product.tenHH}</td>
                          <td>
                            {product.soLuongTon} {product.donViTinh}
                          </td>
                          <td>{product.tenDM}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {canManage &&
                  slotProducts.map((product) => (
                    <div className="storage-move-row" key={`move-${product.maHH}`}>
                      <label className="field">
                        <span>Chuyển sản phẩm sang vị trí</span>
                        <select
                          value={destination}
                          onChange={(event) => setDestination(event.target.value)}
                        >
                          <option value="">Chọn vị trí còn trống</option>
                          {slots
                            .filter(
                              (slot) =>
                                (!slot.danhMucChoPhep?.length ||
                                  slot.danhMucChoPhep.includes(product.maDM ?? -1)) &&
                                !products.some(
                                  (item) =>
                                    item.maHH !== product.maHH &&
                                    item.viTriKe?.toLocaleUpperCase("vi") ===
                                      slot.maViTriCode.toLocaleUpperCase("vi"),
                                ) &&
                                slot.maViTriCode !== product.viTriKe,
                            )
                            .map((slot) => (
                              <option key={slot.maViTri} value={slot.maViTriCode}>
                                {slot.maViTriCode} · sức chứa {slot.sucChua}
                              </option>
                            ))}
                        </select>
                      </label>
                      <label className="field storage-move-quantity">
                        <span>Số lượng chuyển (tối đa {product.soLuongTon})</span>
                        <input
                          type="number"
                          min={1}
                          max={product.soLuongTon}
                          step={1}
                          value={moveQuantity}
                          onChange={(event) => setMoveQuantity(event.target.value)}
                        />
                      </label>
                      <button
                        type="button"
                        className="button button-primary"
                        disabled={!destination || !moveQuantity || saving}
                        onClick={() => void moveProduct(product)}
                      >
                        {saving ? "Đang chuyển..." : "Chuyển vị trí"}
                      </button>
                    </div>
                  ))}
              </>
            ) : (
              <EmptyState message="Ô kệ này hiện chưa có sản phẩm." />
            )}
          </section>
        </div>
      )}
    </>
  );
}
