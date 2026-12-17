/**
 * Màn hình nhật ký thao tác cho admin: tìm kiếm, lọc theo thời gian/phân hệ/hành động/vai trò.
 * Gọi API /api/nhat-ky để phân trang và mở chi tiết dữ liệu trước/sau thay đổi.
 */
import { Fragment, useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import type { AuditLog, AuditLogPage } from "../types";

type PeriodFilter = "all" | "today" | "7-days" | "30-days";

const pageSize = 20;
const modules = [
  ["TAI_KHOAN", "Tài khoản"],
  ["HANG_HOA", "Hàng hóa"],
  ["PHIEU_NHAP", "Phiếu nhập"],
  ["PHIEU_XUAT", "Phiếu xuất"],
] as const;
const actions = [
  ["THEM_MOI", "Thêm mới"],
  ["CAP_NHAT", "Cập nhật"],
  ["XOA", "Xóa"],
  ["DOI_TRANG_THAI", "Đổi trạng thái"],
  ["CAP_NHAT_TRANG_THAI", "Đổi trạng thái"],
  ["NGUNG_HOAT_DONG", "Ngừng hoạt động"],
  ["KICH_HOAT", "Kích hoạt"],
  ["DOI_VAI_TRO", "Đổi vai trò"],
] as const;
const moduleActions: Record<(typeof modules)[number][0], readonly (typeof actions)[number][0][]> = {
  TAI_KHOAN: ["THEM_MOI", "DOI_VAI_TRO", "NGUNG_HOAT_DONG", "KICH_HOAT"],
  HANG_HOA: ["THEM_MOI", "CAP_NHAT", "NGUNG_HOAT_DONG", "KICH_HOAT"],
  PHIEU_NHAP: ["THEM_MOI", "DOI_TRANG_THAI"],
  PHIEU_XUAT: ["THEM_MOI", "DOI_TRANG_THAI"],
};

function localDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function periodDates(period: PeriodFilter) {
  if (period === "all") return {};
  const today = new Date();
  const end = localDate(today);
  if (period === "today") return { tuNgay: end, denNgay: end };
  today.setDate(today.getDate() - (period === "7-days" ? 6 : 29));
  return { tuNgay: localDate(today), denNgay: end };
}

function formatTime(value: string) {
  const [date, time] = value.split("T");
  if (!date || !time) return value;
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year} ${time.slice(0, 5)}`;
}

function splitActor(value: string) {
  const match = value.match(/^(.*)\s+\(([^()]*)\)$/);
  return match ? { name: match[1], role: match[2] } : { name: value, role: "" };
}

function moduleLabel(value: string) {
  return modules.find(([code]) => code === value)?.[1] ?? value;
}

function actionLabel(value: string, module?: string, newData?: string | null) {
  if ((module === "TAI_KHOAN" && value === "DOI_TRANG_THAI") ||
      value === "CAP_NHAT_TRANG_THAI") {
    const status = snapshotFields(newData ?? null).trangThai;
    if (status === "Ngừng hoạt động") return "Ngừng hoạt động";
    if (status === "Hoạt động") return "Kích hoạt";
    return "Đổi trạng thái";
  }
  return actions.find(([code]) => code === value)?.[1] ?? value;
}

function actionTone(value: string, module: string, newData: string | null) {
  if (value === "THEM_MOI") return "audit-action-created";
  if (value === "CAP_NHAT") return "audit-action-updated";
  if (((module === "TAI_KHOAN" && value === "DOI_TRANG_THAI") ||
      value === "CAP_NHAT_TRANG_THAI") &&
      snapshotFields(newData).trangThai === "Hoạt động") return "audit-action-enabled";
  if (value === "XOA" || value === "DOI_TRANG_THAI" || value === "CAP_NHAT_TRANG_THAI") return "audit-action-danger";
  return "audit-action-neutral";
}

function snapshotFields(value: string | null): Record<string, unknown> {
  if (!value) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return { "Dữ liệu": parsed };
  } catch {
    return { "Dữ liệu": value };
  }
}

function displayValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export default function AuditLogsPage() {
  const [result, setResult] = useState<AuditLogPage | null>(null);
  const [keyword, setKeyword] = useState("");
  const [moduleFilter, setModuleFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [period, setPeriod] = useState<PeriodFilter>("all");
  const [page, setPage] = useState(0);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Đợi 250 ms sau thay đổi bộ lọc; hủy yêu cầu cũ để kết quả đến muộn không ghi đè kết quả mới.
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({ page: String(page), size: String(pageSize) });
      if (keyword.trim()) params.set("keyword", keyword.trim());
      if (moduleFilter) params.set("phanHe", moduleFilter);
      if (actionFilter) params.set("hanhDong", actionFilter);
      if (statusFilter) params.set("trangThai", statusFilter);
      if (roleFilter) params.set("vaiTro", roleFilter);
      Object.entries(periodDates(period)).forEach(([key, value]) => params.set(key, value));

      setLoading(true);
      setError("");
      void apiRequest<AuditLogPage>(`/api/nhat-ky?${params.toString()}`, {
        signal: controller.signal,
      })
        .then((data) => {
          if (!controller.signal.aborted) setResult(data);
        })
        .catch((cause: unknown) => {
          if (!controller.signal.aborted) {
            setError(cause instanceof Error ? cause.message : "Không tải được nhật ký thao tác.");
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [actionFilter, keyword, moduleFilter, page, period, roleFilter, statusFilter]);

  // Phân trang nhật ký do backend xử lý và bắt đầu từ 0; đổi bộ lọc thì quay lại trang đầu.
  const changeFilter = (update: () => void) => {
    update();
    setPage(0);
  };
  const totalPages = result?.totalPages ?? 0;
  const currentPage = result?.page ?? page;
  const firstVisiblePage = Math.max(0, Math.min(currentPage - 2, totalPages - 5));
  const visiblePages = Array.from(
    { length: Math.min(totalPages, 5) },
    (_, index) => firstVisiblePage + index,
  );

  return (
    <section className="workspace-page">
      <section className="panel data-panel account-list-panel audit-log-panel">
        <div className="audit-toolbar">
          <label className="account-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              aria-label="Tìm theo tên người thực hiện"
              placeholder="Tìm người thực hiện"
              value={keyword}
              onChange={(event) => changeFilter(() => setKeyword(event.target.value))}
            />
          </label>
          <select
            aria-label="Lọc theo vai trò người thực hiện"
            value={roleFilter}
            onChange={(event) => changeFilter(() => setRoleFilter(event.target.value))}
          >
            <option value="">Tất cả vai trò</option>
            <option value="EMPLOYEE">Nhân viên</option>
            <option value="ADMIN">Admin</option>
            <option value="MANAGER">Quản lý</option>
          </select>
          <select
            aria-label="Lọc theo phân hệ và thao tác"
            value={
              moduleFilter
                ? actionFilter
                  ? `action:${moduleFilter}:${statusFilter
                    ? statusFilter === "Ngừng hoạt động" ? "NGUNG_HOAT_DONG" : "KICH_HOAT"
                    : actionFilter}`
                  : `module:${moduleFilter}`
                : ""
            }
            onChange={(event) =>
              changeFilter(() => {
                const [, moduleCode = "", actionCode = ""] = event.target.value.split(":");
                setModuleFilter(moduleCode);
                const status = actionCode === "NGUNG_HOAT_DONG" ? "Ngừng hoạt động"
                  : actionCode === "KICH_HOAT" ? "Hoạt động" : "";
                setStatusFilter(status);
                setActionFilter(status
                  ? moduleCode === "TAI_KHOAN" ? "DOI_TRANG_THAI" : "CAP_NHAT_TRANG_THAI"
                  : actionCode);
              })
            }
          >
            <option value="">Tất cả hoạt động</option>
            {modules.map(([code, label]) => (
              <Fragment key={code}>
                <option value={`module:${code}`}>{label}</option>
                {moduleActions[code].map((action) => (
                  <option
                    key={action}
                    value={`action:${code}:${action}`}
                  >{`\u00a0\u00a0\u00a0${actionLabel(action, code)}`}</option>
                ))}
              </Fragment>
            ))}
          </select>
          <select
            aria-label="Lọc theo khoảng thời gian"
            value={period}
            onChange={(event) => changeFilter(() => setPeriod(event.target.value as PeriodFilter))}
          >
            <option value="all">Tất cả thời gian</option>
            <option value="today">Hôm nay</option>
            <option value="7-days">7 ngày qua</option>
            <option value="30-days">30 ngày qua</option>
          </select>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}
        {loading ? (
          <div className="loading-state" role="status">
            Đang tải nhật ký...
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Thời gian</th>
                    <th>Người thực hiện</th>
                    <th>Phân hệ &amp; hành động</th>
                    <th>Chi tiết</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {result?.content.map((log) => {
                    const actor = splitActor(log.nguoiThucHien);
                    const hasDetails = Boolean(log.duLieuCu || log.duLieuMoi);
                    return (
                      <tr key={log.id}>
                        <td className="audit-time">{formatTime(log.thoiGian)}</td>
                        <td>
                          <div className="audit-actor">
                            <span>{actor.name}</span>
                            {actor.role && <small>{actor.role}</small>}
                          </div>
                        </td>
                        <td>
                          <div className="audit-tags">
                            <span className="audit-module-badge">{moduleLabel(log.phanHe)}</span>
                            <span className={`audit-action-badge ${actionTone(log.hanhDong, log.phanHe, log.duLieuMoi)}`}>
                              {actionLabel(log.hanhDong, log.phanHe, log.duLieuMoi)}
                            </span>
                          </div>
                        </td>
                        <td>{log.chiTiet}</td>
                        <td>
                          {hasDetails && (
                            <button
                              type="button"
                              className="button button-secondary audit-detail-button"
                              onClick={() => setSelectedLog(log)}
                            >
                              Xem chi tiết
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!result?.content.length && (
                <div className="loading-state">Không tìm thấy nhật ký phù hợp.</div>
              )}
            </div>
            {result && result.totalElements > 0 && (
              <div className="pagination audit-pagination">
                <span>
                  Hiển thị {currentPage * result.size + 1}–
                  {Math.min((currentPage + 1) * result.size, result.totalElements)} /{" "}
                  {result.totalElements} thao tác · 20/trang
                </span>
                <nav aria-label="Phân trang nhật ký thao tác">
                  <button
                    type="button"
                    className="button button-secondary"
                    disabled={currentPage === 0}
                    onClick={() => setPage(currentPage - 1)}
                  >
                    Trước
                  </button>
                  {visiblePages.map((pageNumber) => (
                    <button
                      key={pageNumber}
                      type="button"
                      className={`button button-secondary audit-page-button${pageNumber === currentPage ? " audit-page-current" : ""}`}
                      aria-label={`Trang ${pageNumber + 1}`}
                      aria-current={pageNumber === currentPage ? "page" : undefined}
                      onClick={() => setPage(pageNumber)}
                    >
                      {pageNumber + 1}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="button button-secondary"
                    disabled={currentPage >= totalPages - 1}
                    onClick={() => setPage(currentPage + 1)}
                  >
                    Sau
                  </button>
                </nav>
              </div>
            )}
          </>
        )}
      </section>

      {selectedLog && (
        <div
          className="audit-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedLog(null);
          }}
        >
          <section
            className="panel audit-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="audit-detail-title"
          >
            <div className="panel-heading">
              <div>
                <h2 id="audit-detail-title">Chi tiết thao tác</h2>
              </div>
              <button type="button" className="text-button" onClick={() => setSelectedLog(null)}>
                Đóng
              </button>
            </div>
            <dl className="audit-detail-summary">
              <div>
                <dt>Thời gian</dt>
                <dd>{formatTime(selectedLog.thoiGian)}</dd>
              </div>
              <div>
                <dt>Người thực hiện</dt>
                <dd>{selectedLog.nguoiThucHien}</dd>
              </div>
              <div>
                <dt>Phân hệ</dt>
                <dd>{moduleLabel(selectedLog.phanHe)}</dd>
              </div>
              <div>
                <dt>Hành động</dt>
                <dd>{actionLabel(selectedLog.hanhDong, selectedLog.phanHe, selectedLog.duLieuMoi)}</dd>
              </div>
              <div>
                <dt>Chi tiết</dt>
                <dd>{selectedLog.chiTiet}</dd>
              </div>
            </dl>
            <div className="table-wrap audit-changes-table">
              <table>
                <thead>
                  <tr>
                    <th>Trường</th>
                    <th>Trước khi sửa</th>
                    <th>Sau khi sửa</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from(
                    new Set([
                      ...Object.keys(snapshotFields(selectedLog.duLieuCu)),
                      ...Object.keys(snapshotFields(selectedLog.duLieuMoi)),
                    ]),
                  ).map((field) => (
                    <tr key={field}>
                      <th scope="row">{field}</th>
                      <td>{displayValue(snapshotFields(selectedLog.duLieuCu)[field])}</td>
                      <td>{displayValue(snapshotFields(selectedLog.duLieuMoi)[field])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
