/**
 * Màn hình quản lý tài khoản: bảng danh sách, tìm kiếm, lọc vai trò/trạng thái và phân trang.
 * Dữ liệu/API/handler: hooks/useAccountsPage.ts; popup tạo và nhập Excel: components/accounts/.
 */
import useAccountsPage, {
  matchesAccountRoleFilter,
  accountRoleBadgeClass,
} from "../hooks/useAccountsPage";
import CreateAccountDialog from "../components/accounts/CreateAccountDialog";
import AccountExcelDialog from "../components/accounts/AccountExcelDialog";

export default function AccountsPage({ currentEmployeeId }: { currentEmployeeId: number }) {
  const state = useAccountsPage(currentEmployeeId);
  const {
    loading,
    error,
    notice,
    query,
    setQuery,
    setPage,
    roleValues,
    setRoleValues,
    roleFilter,
    setRoleFilter,
    statusFilter,
    setStatusFilter,
    roles,
    setExcelOpen,
    setExcelError,
    openAccountForm,
    filtered,
    pages,
    currentPage,
    firstRow,
    rows,
    saveRole,
    canEditRole,
    toggle,
  } = state;
  return (
    <section className="workspace-page">
      {(error || notice) && (
        <div className={`alert ${error ? "alert-error" : "alert-success"}`}>{error || notice}</div>
      )}
      <section className="panel data-panel account-list-panel">
        <div className="account-toolbar">
          <h2>Danh sách tài khoản</h2>
          <div className="account-tools">
            <label className="account-search">
              <span>⌕</span>
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm theo tên"
              />
            </label>
            <select
              className="account-filter-select"
              aria-label="Lọc tài khoản theo trạng thái"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="Hoạt động">Hoạt động</option>
              <option value="Ngừng hoạt động">Ngừng hoạt động</option>
            </select>
            <button
              type="button"
              className="button button-primary"
              onClick={() => {
                setExcelError("");
                setExcelOpen(true);
              }}
            >
              Upload file Excel
            </button>
            <button type="button" className="button button-primary" onClick={openAccountForm}>
              + Tạo tài khoản
            </button>
          </div>
        </div>
        <div className="account-role-filters" role="group" aria-label="Lọc tài khoản theo vai trò">
          {(
            [
              ["all", "Tất cả"],
              ["admin", "Admin"],
              ["manager", "Quản lý"],
              ["employee", "Nhân viên"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`account-role-filter${roleFilter === value ? " account-role-filter-active" : ""}`}
              aria-pressed={roleFilter === value}
              onClick={() => {
                setRoleFilter(value);
                setPage(1);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {loading ? (
          <div className="loading-state">Đang tải...</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">STT</th>
                  <th>Họ tên</th>
                  <th>Vai trò</th>
                  <th>Thông tin liên lạc</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((account, index) => (
                  <tr key={account.maTK}>
                    <td>{firstRow + index + 1}</td>
                    <td>{account.hoTen}</td>
                    <td>
                      <div className="account-role-control">
                        <span
                          className={`account-role-badge ${accountRoleBadgeClass(account.tenVaiTro)}`}
                        >
                          {account.tenVaiTro}
                        </span>
                        {canEditRole(account) && (
                          <>
                            <select
                              value={roleValues[account.maTK] ?? ""}
                              onChange={(event) => {
                                const role = event.target.value;
                                setRoleValues((current) => ({ ...current, [account.maTK]: role }));
                              }}
                            >
                              {!roleValues[account.maTK] && <option value="">Chọn vai trò</option>}
                              {roles.map((choice) => (
                                <option key={choice.maVaiTro} value={choice.maVaiTro}>
                                  {choice.tenVaiTro}
                                </option>
                              ))}
                            </select>
                            <button
                              className="button button-secondary account-action-button"
                              disabled={!roleValues[account.maTK]}
                              onClick={() => void saveRole(account)}
                            >
                              Lưu
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                    <td>
                      <div>SĐT: {account.soDienThoai || "—"}</div>
                      <div>Email: {account.email || "—"}</div>
                    </td>
                    <td>
                      <span
                        className={
                          account.trangThai === "Hoạt động" ? "status-active" : "status-inactive"
                        }
                      >
                        {account.trangThai}
                      </span>
                    </td>
                    <td>
                      <span
                        title={
                          account.trangThai === "Hoạt động" &&
                          matchesAccountRoleFilter(account.tenVaiTro, "admin")
                            ? "Đổi vai trò admin trước khi ngừng hoạt động tài khoản."
                            : undefined
                        }
                      >
                        <button
                          className="button button-secondary account-action-button"
                          disabled={
                            account.trangThai === "Hoạt động" &&
                            matchesAccountRoleFilter(account.tenVaiTro, "admin")
                          }
                          onClick={() => void toggle(account)}
                        >
                          {account.trangThai === "Hoạt động" ? "Ngừng hoạt động" : "Kích hoạt"}
                        </button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <div className="loading-state">Không tìm thấy tài khoản phù hợp.</div>}
          </div>
        )}
        <div className="pagination">
          <span>
            Trang {currentPage}/{pages} · {filtered.length} tài khoản
          </span>
          <button
            className="button button-secondary"
            disabled={currentPage <= 1}
            onClick={() => setPage(currentPage - 1)}
          >
            Trước
          </button>
          <button
            className="button button-secondary"
            disabled={currentPage >= pages}
            onClick={() => setPage(currentPage + 1)}
          >
            Sau
          </button>
        </div>
      </section>
      <AccountExcelDialog state={state} />
      <CreateAccountDialog state={state} />
    </section>
  );
}
