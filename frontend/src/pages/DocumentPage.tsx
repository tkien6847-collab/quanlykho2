/**
 * Màn hình danh sách và thao tác phiếu nhập/xuất: mở form, chi tiết, gửi duyệt và duyệt phiếu.
 * kind chọn nhập/xuất, approval chọn chế độ duyệt; API/state nằm trong hooks/useDocumentPage.tsx.
 * Form nằm trong components/DocumentForm.tsx; chi tiết và in nằm trong components/documents/.
 */
import DocumentForm from "../components/DocumentForm";
import useDocumentPage, { idOf, money } from "../hooks/useDocumentPage";
import DocumentPrint from "../components/documents/DocumentPrint";
import DocumentDetailDialog from "../components/documents/DocumentDetailDialog";
import { useEffect, useState } from "react";
import type { DetailLine } from "../components/DocumentForm";
import { apiRequest } from "../services/api";
import type { InventoryDocument, PersonalProfile } from "../types";

export default function DocumentPage({
  kind,
  approval = false,
  employeeId,
}: {
  kind: "inbound" | "outbound";
  approval?: boolean;
  employeeId?: number;
}) {
  const priorityPageSize = 5;
  const [priorityPage, setPriorityPage] = useState(1);
  const [initialOutboundLine, setInitialOutboundLine] = useState<DetailLine | null>(null);
  const [creatorName, setCreatorName] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [appliedDateRange, setAppliedDateRange] = useState({ from: "", to: "" });
  const [dateRangeError, setDateRangeError] = useState("");
  const state = useDocumentPage({ kind, approval, employeeId });
  const {
    inbound,
    endpoint,
    catalog,
    detail,
    setDetail,
    editing,
    setEditing,
    busy,
    error,
    setError,
    notice,
    setNotice,
    reviewFilter,
    setReviewFilter,
    employeeFilter,
    setEmployeeFilter,
    doc,
    reload,
    addCustomerToCatalog,
    display,
    run,
    mutate,
    partner,
    visibleDocs,
    priorityLots,
  } = state;
  const priorityPageCount = Math.max(1, Math.ceil(priorityLots.length / priorityPageSize));
  const safePriorityPage = Math.min(priorityPage, priorityPageCount);
  const priorityPageStart = (safePriorityPage - 1) * priorityPageSize;
  const visiblePriorityLots = priorityLots.slice(
    priorityPageStart,
    priorityPageStart + priorityPageSize,
  );
  const filteredDocs = visibleDocs.filter((item) => {
    const date = inbound ? item.ngayNhap : item.ngayXuat;
    return Boolean(date) &&
      (!appliedDateRange.from || date! >= appliedDateRange.from) &&
      (!appliedDateRange.to || date! <= appliedDateRange.to);
  });

  const applyDateFilter = () => {
    if (dateFrom && dateTo && dateFrom > dateTo) {
      setDateRangeError("Ngày bắt đầu không được sau ngày kết thúc.");
      return;
    }
    setDateRangeError("");
    setAppliedDateRange({ from: dateFrom, to: dateTo });
  };

  useEffect(() => {
    setPriorityPage(1);
  }, [priorityLots.length]);

  useEffect(() => {
    if (!editing || !inbound || doc?.tenNguoiLap) return;
    const controller = new AbortController();
    void apiRequest<PersonalProfile>("/api/auth/me/profile", { signal: controller.signal })
      .then((profile) => setCreatorName(profile.hoTen))
      .catch(() => { /* The receipt can still be submitted if the profile is unavailable. */ });
    return () => controller.abort();
  }, [editing, inbound, doc?.tenNguoiLap]);

  return (
    <section className="workspace-page">
      {!editing && !detail && (error || notice) && (
        <div
          className={`alert ${error ? "alert-error" : "alert-success"}`}
          role={error ? "alert" : "status"}
        >
          {error || notice}
        </div>
      )}
      <section className="panel data-panel">
        <div className="panel-heading">
          <h2>Danh sách phiếu {inbound ? "nhập" : "xuất"}</h2>
          {!approval && (
            <div className="wms-actions">
              <button
                className="button button-secondary"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await reload();
                    if (doc) await display(idOf(doc));
                  })
                }
              >
                Làm mới
              </button>
              <button
                className="button button-primary"
                disabled={busy}
                onClick={() => {
                  setDetail(null);
                  setInitialOutboundLine(null);
                  setEditing(true);
                  setError("");
                  setNotice("");
                }}
              >
                + Lập phiếu
              </button>
            </div>
          )}
        </div>
        {!inbound && !approval && (
          <section className="outbound-priority-panel" aria-labelledby="outbound-priority-title">
            <div className="outbound-priority-heading">
              <div>
                <h3 id="outbound-priority-title">Hàng ưu tiên xử lý</h3>
                <p>
                  Ưu tiên hạn sử dụng gần nhất; nếu cùng hạn, ưu tiên lô nhập trước (FEFO → FIFO).
                </p>
              </div>
              <strong>{priorityLots.length} lô khả dụng</strong>
            </div>
            {priorityLots.length ? (
              <>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Ưu tiên</th>
                      <th>Mã hàng</th>
                      <th>Tên hàng</th>
                      <th>Ngày sản xuất</th>
                      <th>Hạn sử dụng</th>
                      <th>Ngày nhập</th>
                      <th>Vị trí</th>
                      <th>Còn lại</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePriorityLots.map((lot, index) => (
                      <tr
                        key={lot.id}
                        className="outbound-priority-row"
                        tabIndex={0}
                        aria-label={`Lập phiếu xuất cho ${catalog.products.find((item) => item.maHH === lot.maHH)?.tenHH ?? lot.maHH}`}
                        onClick={() => {
                          setDetail(null);
                          setInitialOutboundLine({
                            id: { maHH: lot.maHH },
                            maLo: lot.maLo ?? undefined,
                            ngaySanXuat: lot.ngaySanXuat ?? undefined,
                            hanSuDung: lot.hanSuDung ?? undefined,
                            soLuongXuat: lot.conLai,
                            donGiaXuat: catalog.products.find((item) => item.maHH === lot.maHH)?.donGia ?? 0,
                          });
                          setEditing(true);
                          setError("");
                          setNotice("");
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setDetail(null);
                            setInitialOutboundLine({
                              id: { maHH: lot.maHH },
                              maLo: lot.maLo ?? undefined,
                              ngaySanXuat: lot.ngaySanXuat ?? undefined,
                              hanSuDung: lot.hanSuDung ?? undefined,
                              soLuongXuat: lot.conLai,
                              donGiaXuat: catalog.products.find((item) => item.maHH === lot.maHH)?.donGia ?? 0,
                            });
                            setEditing(true);
                            setError("");
                            setNotice("");
                          }
                        }}
                      >
                        <td>{priorityPageStart + index + 1}</td>
                        <td>{lot.maHH}</td>
                        <td>
                          {catalog.products.find((item) => item.maHH === lot.maHH)?.tenHH ??
                            "Hàng không xác định"}
                        </td>
                        <td>{lot.ngaySanXuat || "—"}</td>
                        <td>{lot.hanSuDung || "Không hạn dùng"}</td>
                        <td>{lot.ngayNhap || "—"}</td>
                        <td>{lot.viTri || "Chưa có"}</td>
                        <td>{lot.conLai}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {priorityPageCount > 1 && (
                <div className="pagination">
                  <button
                    type="button"
                    className="button button-secondary"
                    disabled={safePriorityPage === 1}
                    onClick={() => setPriorityPage((page) => page - 1)}
                  >
                    Trước
                  </button>
                  <span>
                    Trang {safePriorityPage}/{priorityPageCount}
                  </span>
                  <button
                    type="button"
                    className="button button-secondary"
                    disabled={safePriorityPage === priorityPageCount}
                    onClick={() => setPriorityPage((page) => page + 1)}
                  >
                    Sau
                  </button>
                </div>
              )}
              </>
            ) : (
              <p className="outbound-priority-empty">
                Hiện không có lô hàng đạt điều kiện xuất kho.
              </p>
            )}
          </section>
        )}
        {approval && (
          <div
            className="wms-review-filters"
            role="group"
            aria-label={`Lọc phiếu ${inbound ? "nhập" : "xuất"} theo trạng thái`}
          >
            {(
              [
                ["pending", "Chờ duyệt"],
                ["approved", "Đã duyệt"],
                ["cancelled", "Đã hủy"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`button ${reviewFilter === value ? "button-primary" : "button-secondary"}`}
                aria-pressed={reviewFilter === value}
                onClick={() => {
                  setReviewFilter(value);
                  setDetail(null);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {!approval && employeeId !== undefined && (
          <div
            className="wms-review-filters"
            role="group"
            aria-label={`Lọc phiếu ${inbound ? "nhập" : "xuất"} của nhân viên theo trạng thái`}
          >
            {(
              [
                ["pending", "Chờ duyệt"],
                ["approved", "Đã duyệt"],
                ["cancelled", "Đã hủy"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`button ${employeeFilter === value ? "button-primary" : "button-secondary"}`}
                aria-pressed={employeeFilter === value}
                onClick={() => {
                  setEmployeeFilter(employeeFilter === value ? "all" : value);
                  setDetail(null);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <div className="document-date-filter">
          <label className="field">
            Từ ngày
            <input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
          </label>
          <label className="field">
            Đến ngày
            <input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
          </label>
          <button type="button" className="button button-primary" onClick={applyDateFilter}>
            Tìm
          </button>
        </div>
        {dateRangeError && <div className="alert alert-error" role="alert">{dateRangeError}</div>}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mã phiếu</th>
                <th>Ngày</th>
                <th>Nghiệp vụ</th>
                <th>Đối tác / kho</th>
                <th>Tổng tiền (đ)</th>
                <th>Trạng thái</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filteredDocs.map((d) => (
                <tr key={idOf(d)}>
                  <td>{d.maPhieu || `#${idOf(d)}`}</td>
                  <td>{d.ngayNhap || d.ngayXuat}</td>
                  <td>{d.loai || (inbound ? "Nhà cung cấp" : "Xuất bán")}</td>
                  <td>{partner(d)}</td>
                  <td>{money(d.tongTien)}</td>
                  <td>{d.trangThai}</td>
                  <td>
                    <button
                      className="text-button"
                      disabled={busy}
                      onClick={() => void run(() => display(idOf(d)))}
                    >
                      Xem phiếu
                    </button>
                  </td>
                </tr>
              ))}
              {!filteredDocs.length && (
                <tr>
                  <td colSpan={7}>
                    {approval
                      ? "Không có phiếu ở trạng thái này."
                      : employeeFilter === "all"
                        ? "Không có phiếu nào."
                        : `Không có phiếu ${employeeFilter === "pending" ? "Chờ duyệt" : employeeFilter === "approved" ? "Đã duyệt" : "Đã hủy"}.`}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      {editing && (
        <div
          className="document-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) setEditing(false);
          }}
        >
          <div
            className="document-modal-content"
            role="dialog"
            aria-modal="true"
            aria-labelledby="document-form-title"
          >
            <DocumentForm
              inbound={inbound}
              catalog={catalog}
              doc={doc}
              lines={detail?.chiTiet}
              initialLine={initialOutboundLine ?? undefined}
              busy={busy}
              error={error}
              creatorName={doc?.tenNguoiLap || creatorName}
              onCustomerCreated={addCustomerToCatalog}
              close={() => {
                setInitialOutboundLine(null);
                setEditing(false);
                setError("");
              }}
              save={(body) => {
                if (inbound && !doc) {
                  void run(async () => {
                    const saved = await apiRequest<InventoryDocument>("/api/phieu-nhap/tao-va-gui-duyet", {
                      method: "POST",
                      body: JSON.stringify(body),
                    });
                    setEditing(false);
                    setDetail(null);
                    if (employeeId !== undefined) setEmployeeFilter("pending");
                    setNotice(`Đã gửi phiếu nhập ${saved.maPhieu || ""} để quản lý duyệt.`);
                    await reload();
                  });
                  return;
                }
                void mutate(
                  doc ? endpoint + "/" + idOf(doc) : endpoint,
                  doc ? "PUT" : "POST",
                  body,
                  inbound ? "Đã lập phiếu nhập." : "Đã lập phiếu xuất.",
                );
              }}
            />
          </div>
        </div>
      )}
      <DocumentDetailDialog state={state} />
      <DocumentPrint state={state} />
    </section>
  );
}
