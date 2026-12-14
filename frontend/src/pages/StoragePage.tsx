/**
 * Màn hình sơ đồ kho: danh sách kệ, tầng, ô, mức sử dụng và bộ lọc vị trí.
 * API/state/quản lý kệ/chuyển hàng: hooks/useStoragePage.ts; các popup: components/storage/.
 */
import EmptyState from "../components/EmptyState";
import useStoragePage, { slotProductsCount } from "../hooks/useStoragePage";
import RackFormDialog from "../components/storage/RackFormDialog";
import StorageSlotDialog from "../components/storage/StorageSlotDialog";

export default function StoragePage({ canManage }: { canManage: boolean }) {
  const state = useStoragePage({ canManage });
  const {
    products,
    categories,
    selectedRack,
    setSelectedRack,
    selectedSlotCode,
    setSelectedSlotCode,
    setDestination,
    loading,
    saving,
    error,
    notice,
    categoryFilter,
    setCategoryFilter,
    occupancyFilter,
    setOccupancyFilter,
    setRackPage,
    load,
    racks,
    rackSlots,
    selectedRackInfo,
    editRack,
    startCreateRack,
    deleteRack,
    occupancy,
    rackStats,
    visibleRacks,
    rackPageCount,
    safeRackPage,
    pagedRacks,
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
      <section className="storage-layout">
        <aside className="panel storage-filters">
          <div className="storage-sidebar-heading">
            <div className="panel-heading">
              <div>
                <h2>Bộ lọc</h2>
                <p>
                  {visibleRacks.length}/{racks.length} kệ phù hợp
                </p>
              </div>
            </div>
            {canManage && (
              <button
                type="button"
                className="button button-primary"
                onClick={startCreateRack}
                disabled={saving}
              >
                + Thêm kệ
              </button>
            )}
          </div>
          <label className="field">
            <span>Danh mục được phép</span>
            <select
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setRackPage(1);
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
          <label className="field">
            <span>Tình trạng sức chứa</span>
            <select
              value={occupancyFilter}
              onChange={(event) => {
                setOccupancyFilter(event.target.value as typeof occupancyFilter);
                setRackPage(1);
              }}
            >
              <option value="all">Tất cả tình trạng</option>
              <option value="near">Sắp đầy (&gt;80%)</option>
              <option value="empty">Trống (0%)</option>
              <option value="normal">Bình thường (1–80%)</option>
              <option value="full">Đầy (100%)</option>
            </select>
          </label>
          <div className="storage-sidebar-list-heading">
            <div>
              <h2>Danh sách kệ</h2>
              <p>{loading ? "Đang tải..." : `${visibleRacks.length} kệ phù hợp`}</p>
            </div>
          </div>
          {loading ? (
            <div className="loading-state">Đang tải danh sách kệ...</div>
          ) : pagedRacks.length === 0 ? (
            <EmptyState message="Không có kệ phù hợp với bộ lọc đã chọn." />
          ) : (
            <div className="storage-rack-grid">
              {pagedRacks.map((rack) => {
                const stats = rackStats(rack);
                const categoryNames = stats.config?.danhMucChoPhep.length
                  ? stats.config.danhMucChoPhep.map(
                      (id) =>
                        categories.find((category) => category.maDM === id)?.tenDM ??
                        `Danh mục #${id}`,
                    )
                  : ["Tất cả danh mục"];
                const statusLabel =
                  stats.status === "empty"
                    ? "Trống"
                    : stats.status === "full"
                      ? "Đầy"
                      : stats.status === "near"
                        ? "Sắp đầy"
                        : "Đang sử dụng";
                return (
                  <article
                    key={rack}
                    className={`storage-rack-card ${selectedRack === rack ? "storage-rack-card-active" : ""}`}
                  >
                    <button
                      type="button"
                      className="storage-rack-card-select"
                      aria-pressed={selectedRack === rack}
                      onClick={() => {
                        setSelectedRack(rack);
                        setSelectedSlotCode(null);
                      }}
                    >
                      <span className="storage-rack-card-title">
                        <strong>Kệ {rack}</strong>
                        <small
                          className={`storage-rack-status storage-rack-status-${stats.status}`}
                        >
                          {statusLabel}
                        </small>
                      </span>
                      <span className="storage-rack-categories">
                        <strong>Danh mục:</strong> {categoryNames.join(", ")}
                      </span>
                      <span className="storage-rack-meta">
                        Sức chứa {stats.config?.sucChuaMoiO ?? stats.rackRows[0]?.sucChua ?? 0} sản
                        phẩm/ô
                      </span>
                      <span className="storage-rack-progress">
                        <i>
                          <b
                            className={`storage-rack-progress-${stats.status}`}
                            style={{ width: `${stats.percent}%` }}
                          />
                        </i>
                        <small>
                          {stats.percent}% ({stats.quantity.toLocaleString("vi-VN")} /{" "}
                          {stats.capacity.toLocaleString("vi-VN")})
                        </small>
                      </span>
                    </button>
                    {canManage && (
                      <div className="storage-rack-card-actions">
                        <button
                          type="button"
                          className="storage-rack-icon-button storage-rack-edit"
                          disabled={saving}
                          aria-label={`Sửa kệ ${rack}`}
                          title={`Sửa kệ ${rack}`}
                          onClick={() => stats.config && editRack(stats.config)}
                        >
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="m14 5 5 5M4 20l4.3-.9L19 8.4a2.1 2.1 0 0 0-3-3L5.3 16.1 4 20Z" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          className="storage-rack-icon-button storage-rack-delete"
                          disabled={saving}
                          aria-label={`Xóa kệ ${rack}`}
                          title={`Xóa kệ ${rack}`}
                          onClick={() => void deleteRack(rack)}
                        >
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m4 4v5m4-5v5" />
                          </svg>
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
          {visibleRacks.length > 0 && (
            <div className="storage-pagination">
              <button
                type="button"
                className="button button-secondary"
                disabled={safeRackPage <= 1}
                onClick={() => setRackPage((page) => Math.max(1, page - 1))}
              >
                Trước
              </button>
              <span>
                Trang {safeRackPage}/{rackPageCount}
              </span>
              <button
                type="button"
                className="button button-secondary"
                disabled={safeRackPage >= rackPageCount}
                onClick={() => setRackPage((page) => Math.min(rackPageCount, page + 1))}
              >
                Sau
              </button>
            </div>
          )}
        </aside>

        <div className="storage-main">
          <section className="panel data-panel storage-map-panel">
            <div className="panel-heading">
              <div>
                <h2>
                  {selectedRack ? `Sơ đồ kệ ${selectedRack}` : "Sơ đồ kệ"}
                  {rackSlots[0] ? ` (${rackSlots[0].khuVuc})` : ""}
                </h2>
                <p>
                  {selectedRackInfo?.danhMucChoPhep.length
                    ? `Danh mục: ${selectedRackInfo.danhMucChoPhep.map((id) => categories.find((category) => category.maDM === id)?.tenDM ?? `#${id}`).join(", ")}`
                    : selectedRack
                      ? "Kệ cho phép lưu mọi danh mục."
                      : "Chọn một kệ để xem sơ đồ tầng và tình trạng sức chứa."}
                </p>
              </div>
              <button
                type="button"
                className="button button-secondary"
                onClick={() => void load()}
                disabled={loading}
              >
                Làm mới
              </button>
            </div>
            {selectedRack && selectedRackInfo && (
              <div className="storage-rack-overview">
                <div className="storage-rack-overview-categories">
                  <strong>Danh mục lưu trữ</strong>
                  {(selectedRackInfo.danhMucChoPhep.length
                    ? selectedRackInfo.danhMucChoPhep.map(
                        (id) =>
                          categories.find((category) => category.maDM === id)?.tenDM ?? `#${id}`,
                      )
                    : ["Tất cả danh mục"]
                  ).map((name) => (
                    <span key={name}>{name}</span>
                  ))}
                </div>
                <div className="storage-rack-overview-stat">
                  <strong>
                    {(
                      selectedRackInfo.soTang *
                      selectedRackInfo.soOViTang *
                      selectedRackInfo.sucChuaMoiO
                    ).toLocaleString("vi-VN")}
                  </strong>
                  <span>Sức chứa tối đa</span>
                </div>
              </div>
            )}
            {!selectedRack ? (
              <EmptyState message="Chọn một kệ trong danh sách để xem các tầng và ô lưu trữ." />
            ) : loading ? (
              <div className="loading-state">Đang tải sơ đồ...</div>
            ) : (
              <>
                {Array.from(
                  { length: selectedRackInfo?.soTang ?? 0 },
                  (_, index) => (selectedRackInfo?.soTang ?? 0) - index,
                ).map((level) => {
                  const levelSlots = rackSlots
                    .filter((slot) => slot.tang === level)
                    .sort((a, b) => a.viTriO - b.viTriO);
                  return (
                    <div className="storage-level-row" key={level}>
                      <strong className="storage-level-label">Tầng {level}</strong>
                      <div
                        className="storage-bin-grid"
                        style={{
                          gridTemplateColumns: `repeat(${Math.min(selectedRackInfo?.soOViTang ?? 1, 8)}, minmax(82px, 1fr))`,
                        }}
                      >
                        {Array.from({ length: selectedRackInfo?.soOViTang ?? 0 }, (_, index) =>
                          levelSlots.find((slot) => slot.viTriO === index + 1),
                        ).map((slot, index) => {
                          if (!slot)
                            return (
                              <div
                                className="storage-bin storage-bin-missing"
                                key={`${selectedRack}-${level}-${index + 1}`}
                              >
                                <strong>
                                  {selectedRack}-T{level}-{String(index + 1).padStart(2, "0")}
                                </strong>
                                <span>0/{selectedRackInfo?.sucChuaMoiO ?? 0}</span>
                                <small>Ô chưa khởi tạo</small>
                              </div>
                            );
                          const quantity = occupancy(slot);
                          const ratio = slot.sucChua ? (quantity / slot.sucChua) * 100 : 0;
                          const percent = Math.min(100, Math.round(ratio));
                          const status =
                            ratio === 0
                              ? "empty"
                              : ratio >= 100
                                ? "full"
                                : ratio > 80
                                  ? "near"
                                  : "normal";
                          return (
                            <button
                              type="button"
                              key={slot.maViTri}
                              className={`storage-bin storage-bin-${status} ${selectedSlotCode === slot.maViTriCode ? "storage-bin-selected" : ""}`}
                              onClick={() => {
                                setSelectedSlotCode(slot.maViTriCode);
                                setDestination("");
                              }}
                            >
                              <strong>{slot.maViTriCode}</strong>
                              <span>
                                {quantity}/{slot.sucChua} sản phẩm
                              </span>
                              <small>{slotProductsCount(products, slot.maViTriCode)} mã hàng</small>
                              <i>
                                <b style={{ width: `${percent}%` }} />
                              </i>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                <div className="storage-legend">
                  <span>
                    <i className="legend-empty" />
                    Trống
                  </span>
                  <span>
                    <i className="legend-normal" />
                    Bình thường
                  </span>
                  <span>
                    <i className="legend-near" />
                    Sắp đầy
                  </span>
                  <span>
                    <i className="legend-full" />
                    Đầy
                  </span>
                </div>
              </>
            )}
          </section>

          <StorageSlotDialog state={state} />
        </div>
      </section>
      <RackFormDialog state={state} />
    </section>
  );
}
