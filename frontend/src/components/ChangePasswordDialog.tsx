/**
 * Màn hình bắt buộc đổi mật khẩu: kiểm tra hai lần nhập và gọi PUT /api/auth/me/password.
 * Trả danh tính mới về App.tsx để cập nhật trạng thái đăng nhập sau khi đổi thành công.
 */
import { useState, type FormEvent } from "react";
import { apiRequest } from "../services/api";
import type { AuthUser } from "../types";

interface Props {
  onChanged: (identity: AuthUser) => void;
  onLogout: () => void;
}

export default function ChangePasswordDialog({ onChanged, onLogout }: Props) {
  const [matKhauMoi, setMatKhauMoi] = useState("");
  const [xacNhanMatKhau, setXacNhanMatKhau] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    if (matKhauMoi !== xacNhanMatKhau) {
      setError("Hai lần nhập mật khẩu không khớp.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      const identity = await apiRequest<AuthUser>("/api/auth/me/password", {
        method: "PUT",
        body: JSON.stringify({ matKhauMoi, xacNhanMatKhau }),
      });
      // Dùng danh tính mới backend trả về để App cập nhật cờ bắt buộc đổi mật khẩu.
      onChanged(identity);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không đổi được mật khẩu.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="password-change-screen">
      <section
        className="details-modal password-change-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="password-change-title"
      >
        <h2 id="password-change-title">Đổi mật khẩu lần đầu</h2>
        <p>Hãy đặt mật khẩu mới để tiếp tục sử dụng hệ thống.</p>
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}
        <form className="form-stack" onSubmit={(event) => void submit(event)}>
          <label className="field">
            <span>Mật khẩu mới *</span>
            <div className="password-change-input-wrap">
              <input
                type={showNewPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                autoFocus
                value={matKhauMoi}
                onChange={(event) => setMatKhauMoi(event.target.value)}
                disabled={saving}
              />
              <button type="button" className="password-toggle" disabled={saving}
                aria-label={showNewPassword ? "Ẩn mật khẩu mới" : "Hiện mật khẩu mới"}
                aria-pressed={showNewPassword}
                onClick={() => setShowNewPassword((visible) => !visible)}>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
                  <circle cx="12" cy="12" r="2.5" />
                  {!showNewPassword && <path d="M3 3l18 18" />}
                </svg>
              </button>
            </div>
          </label>
          <label className="field">
            <span>Nhập lại mật khẩu mới *</span>
            <div className="password-change-input-wrap">
              <input
                type={showConfirmation ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                value={xacNhanMatKhau}
                onChange={(event) => setXacNhanMatKhau(event.target.value)}
                disabled={saving}
              />
              <button type="button" className="password-toggle" disabled={saving}
                aria-label={showConfirmation ? "Ẩn mật khẩu xác nhận" : "Hiện mật khẩu xác nhận"}
                aria-pressed={showConfirmation}
                onClick={() => setShowConfirmation((visible) => !visible)}>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
                  <circle cx="12" cy="12" r="2.5" />
                  {!showConfirmation && <path d="M3 3l18 18" />}
                </svg>
              </button>
            </div>
          </label>
          <button className="button button-primary" type="submit" disabled={saving}>
            {saving ? "Đang cập nhật..." : "Đổi mật khẩu"}
          </button>
          <button
            className="button button-secondary"
            type="button"
            onClick={onLogout}
            disabled={saving}
          >
            Đăng xuất
          </button>
        </form>
      </section>
    </main>
  );
}
