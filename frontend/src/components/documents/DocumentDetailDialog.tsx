/**
 * Popup chi tiết phiếu: dòng hàng, tồn kho khi duyệt, vị trí cất/lấy và số lượng thực lấy.
 * Hiển thị nút sửa/gửi duyệt/duyệt/hủy/in theo state và handler từ useDocumentPage.tsx.
 */
import type { DocumentPageState } from "../../hooks/useDocumentPage";
import { idOf } from "../../hooks/useDocumentPage";

// Phần giao diện được tách từ DocumentPage.tsx; dùng chung state với màn hình cha.
export default function DocumentDetailDialog({ state }: { state: DocumentPageState }) {
  const {
    approval,
    inbound,
    endpoint,
    title,
    detail,
    setDetail,
    editing,
    setEditing,
    busy,
    counts,
    setCounts,
    reason,
    setReason,
    stockProducts,
    setPrintMode,
    doc,
    owned,
    canEdit,
    canCount,
    actionable,
    mutate,
    product,
    lineTable,
    picks,
    requested,
  } = state;
  return (
    <>
      {!editing && doc && detail && (
        <div
          className="document-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) setDetail(null);
          }}
        >
          <section
            className="panel data-panel document-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`${title} ${doc.maPhieu || `#${idOf(doc)}`}`}
          >
            <div className="panel-heading">
              <div>
                <h2>
                  {title} {doc.maPhieu || `#${idOf(doc)}`}
                </h2>
                <p>
                  {doc.trangThai} · {doc.ngayNhap || doc.ngayXuat}
                </p>
              </div>
              <button className="text-button" disabled={busy} onClick={() => setDetail(null)}>
                Đóng
              </button>
            </div>
            <p className="document-creator-line">
              <strong>Người lập phiếu:</strong> {doc.tenNguoiLap || "Chưa có tên"} (NV #{doc.soNguoiLap ?? doc.maNV})
            </p>
            {doc.ghiChu && <p>Ghi chú · {doc.ghiChu}</p>}
            {(doc.lyDoTra || doc.trangThai === "Đã hủy") && (
              <p>
                <strong>Lý do {doc.trangThai === "Đã hủy" ? "hủy" : "trả phiếu"}</strong> ·{" "}
                {doc.lyDoTra || "Không có lý do được cung cấp"}
              </p>
            )}
            {doc.nguoiDuyet && (
              <p>
                Người duyệt · {doc.nguoiDuyet} · {doc.lucDuyet?.replace("T", " ").slice(0, 19)}
              </p>
            )}
            {lineTable}
            {approval && stockProducts && (
              <div className="wms-stock-review">
                <h3>Tồn kho hiện tại trên hệ thống</h3>
                <p>
                  Số tồn được đọc từ cơ sở dữ liệu khi mở chi tiết phiếu. Hệ thống kiểm tra lại tồn
                  kho và lô hàng khi duyệt.
                </p>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Sản phẩm</th>
                        <th>Tồn hiện tại</th>
                        <th>{inbound ? "Thực nhận" : "Yêu cầu xuất"}</th>
                        <th>Dự kiến sau duyệt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from(requested, ([id, quantity]) => {
                        const current =
                          stockProducts.find((item) => item.maHH === id)?.soLuongTon ?? 0;
                        const after = current + (inbound ? quantity : -quantity);
                        return (
                          <tr key={id}>
                            <td>
                              {product(id)} · #{id}
                            </td>
                            <td>{current}</td>
                            <td>{quantity}</td>
                            <td className={after < 0 ? "wms-stock-shortage" : undefined}>
                              {after < 0 ? `Thiếu ${-after}` : after}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {!!detail.catHang?.length && (
              <>
                <h3>Vị trí cất hàng</h3>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Hàng hóa</th>
                        <th>Lô</th>
                        <th>Tình trạng</th>
                        <th>Ô cất</th>
                        <th>Đã nhập</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.catHang.map((l) => (
                        <tr key={l.id}>
                          <td>{product(l.maHH)}</td>
                          <td>{l.maLo}</td>
                          <td>{l.tinhTrang}</td>
                          <td>{l.viTriNhap}</td>
                          <td>{l.soLuongNhap}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            {picks.length > 0 && (
              <>
                <h3>Danh sách lấy hàng theo lộ trình</h3>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Khu / kệ / tầng / ô</th>
                        <th>Hàng hóa</th>
                        <th>Lô</th>
                        <th>Ngày sản xuất</th>
                        <th>HSD</th>
                        <th>Tình trạng</th>
                        <th>Cần lấy</th>
                        <th>Thực lấy</th>
                      </tr>
                    </thead>
                    <tbody>
                      {picks.map((p) => (
                        <tr key={p.id}>
                          <td>
                            {p.khuVuc} / {p.maKe} / {p.tang} / {p.viTriO}
                          </td>
                          <td>{product(p.maHH)}</td>
                          <td>{p.maLo}</td>
                          <td>{p.ngaySanXuat || "—"}</td>
                          <td>{p.hanSuDung || "—"}</td>
                          <td>{p.tinhTrang}</td>
                          <td>{p.canLay}</td>
                          <td>
                            {canCount ? (
                              <input
                                aria-label={"Số thực lấy lô " + p.maLo + " ô " + p.viTri}
                                className="wms-count"
                                type="number"
                                min={0}
                                step={1}
                                disabled={busy}
                                value={counts[p.id] ?? ""}
                                onChange={(e) => setCounts({ ...counts, [p.id]: e.target.value })}
                              />
                            ) : p.thucLay == null ? (
                              "—"
                            ) : p.thucLay !== p.canLay ? (
                              p.thucLay + " (sai lệch)"
                            ) : (
                              p.thucLay
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            <div className="wms-actions">
              {canEdit && (
                <button
                  className="button button-secondary"
                  disabled={busy}
                  onClick={() => setEditing(true)}
                >
                  {inbound ? "Sửa phiếu nhập" : "Điều chỉnh / lập lại phiếu xuất"}
                </button>
              )}
              {owned && (inbound ? doc.trangThai === "Tạm" : canCount) && (
                <button
                  className="button button-primary"
                  disabled={
                    busy || (!inbound && picks.some((p) => !/^\d+$/.test(counts[p.id] ?? "")))
                  }
                  onClick={() =>
                    void mutate(
                      endpoint + "/" + idOf(doc) + "/gui-duyet",
                      "POST",
                      inbound
                        ? undefined
                        : {
                            chiTiet: picks.map((p) => ({
                              id: p.id,
                              thucLay: Number(counts[p.id]),
                            })),
                          },
                      "Đã gửi phiếu chờ duyệt.",
                    )
                  }
                >
                  Gửi duyệt
                </button>
              )}
              {actionable && (
                <>
                  <button
                    className="button button-primary"
                    disabled={busy}
                    onClick={() =>
                      void mutate(
                        endpoint + "/" + idOf(doc) + "/trang-thai",
                        "PATCH",
                        { trangThai: "Đã duyệt" },
                        "Đã duyệt phiếu và ghi nhận tồn kho.",
                      )
                    }
                  >
                    Duyệt và ghi sổ
                  </button>
                  <label className="field">
                    Lý do từ chối (không bắt buộc)
                    <input
                      maxLength={200}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </label>
                  <button
                    className="button button-secondary"
                    disabled={busy}
                    onClick={() =>
                      void mutate(
                        endpoint + "/" + idOf(doc) + "/trang-thai",
                        "PATCH",
                        { trangThai: "Đã hủy", lyDo: reason.trim() },
                        "Đã hủy phiếu. Nhân viên có thể xem lại chi tiết.",
                      )
                    }
                  >
                    Từ chối / Hủy phiếu
                  </button>
                </>
              )}
              {!inbound && doc.trangThai === "Đã duyệt" && (
                <>
                  <button className="button button-secondary" onClick={() => setPrintMode("phiếu")}>
                    In phiếu xuất
                  </button>
                  {doc.nguoiNhanHang && doc.diaChiGiao && (
                    <button className="button button-secondary" onClick={() => setPrintMode("tem")}>
                      In tem vận chuyển
                    </button>
                  )}
                </>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
