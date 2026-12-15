/**
 * Popup tạo tài khoản: nhập họ tên, tên đăng nhập, email, số điện thoại và chọn vai trò.
 * Dùng state và handler createAccount từ hooks/useAccountsPage.ts.
 */
import type { AccountsPageState } from "../../hooks/useAccountsPage";

// Phần giao diện được tách từ AccountsPage.tsx; dùng chung state với màn hình cha.
export default function CreateAccountDialog({ state }: { state: AccountsPageState }) {
  const {
    accountOpen,
    newAccount,
    setNewAccount,
    accountError,
    saving,
    closeAccountForm,
    createAccount,
  } = state;
  return (
    <>
      {accountOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (!saving && event.target === event.currentTarget) closeAccountForm();
          }}
        >
          <section
            className="details-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-create-title"
          >
            <div className="panel-heading">
              <h2 id="account-create-title">Tạo tài khoản</h2>
              <button
                type="button"
                className="text-button"
                onClick={closeAccountForm}
                disabled={saving}
              >
                Đóng
              </button>
            </div>
            {accountError && (
              <div className="alert alert-error" role="alert">
                {accountError}
              </div>
            )}
     
            <form
              className="form-stack"
              autoComplete="off"
              onSubmit={(event) => void createAccount(event)}
            >
              <fieldset className="account-create-role-field">
                <legend>Vai trò *</legend>
                <div className="account-create-role-options">
                  {(["Nhân viên", "Quản lý"] as const).map((role) => (
                    <label key={role} className="account-create-role-option">
                      <input
                        type="radio"
                        name="account-role"
                        required
                        checked={newAccount.vaiTro === role}
                        onChange={() => setNewAccount((current) => ({ ...current, vaiTro: role }))}
                      />
                      <span>{role}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="field">
                <span>Họ tên *</span>
                <input
                  required
                  maxLength={50}
                  value={newAccount.hoTen}
                  onChange={(event) =>
                    setNewAccount((current) => ({ ...current, hoTen: event.target.value }))
                  }
                />
              </label>
              <label className="field">
                <span>Tên đăng nhập *</span>
                <input
                  required
                  maxLength={50}
                  autoComplete="off"
                  value={newAccount.tenDangNhap}
                  onChange={(event) =>
                    setNewAccount((current) => ({ ...current, tenDangNhap: event.target.value }))
                  }
                />
              </label>
              <label className="field">
                <span>Email *</span>
                <input
                  type="email"
                  required
                  maxLength={100}
                  value={newAccount.email}
                  onChange={(event) =>
                    setNewAccount((current) => ({ ...current, email: event.target.value }))
                  }
                />
              </label>
              <label className="field">
                <span>Số điện thoại *</span>
                <input
                  type="tel"
                  required
                  maxLength={20}
                  value={newAccount.soDienThoai}
                  onChange={(event) =>
                    setNewAccount((current) => ({ ...current, soDienThoai: event.target.value }))
                  }
                />
              </label>
              <button type="submit" className="button button-primary" disabled={saving}>
                {saving ? "Đang tạo..." : "Tạo tài khoản"}
              </button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
