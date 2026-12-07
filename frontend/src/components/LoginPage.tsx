import { useState, type FormEvent } from "react";
import { apiRequest } from "../services/api";
import type { LoginResponse } from "../types";

interface LoginPageProps {
  onLogin: (session: LoginResponse) => void;
  initialMessage?: string;
}

export default function LoginPage({ onLogin, initialMessage = "" }: LoginPageProps) {
  const [tenDangNhap, setTenDangNhap] = useState("");
  const [matKhau, setMatKhau] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(initialMessage);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const session = await apiRequest<LoginResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ tenDangNhap, matKhau }),
      });
      onLogin(session);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể đăng nhập.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-intro" aria-label="Giới thiệu KhoFlow">
        <div className="login-intro-brand"><span className="brand-mark">K</span><strong>KhoFlow</strong></div>
        <div className="login-intro-copy">
          <span className="login-accent" aria-hidden="true" />
          <h1>Hệ thống<br />Quản lý kho</h1>
          <p>Quản lý hàng hóa, nhập – xuất – tồn kho,<br className="login-desktop-break" /> thống kê và báo cáo hiệu quả cho doanh nghiệp.</p>
        </div>
        <img className="login-illustration" src="/images/login-warehouse-shelves.png" alt="Kệ hàng, thùng hàng và laptop theo dõi kho" />
      </section>
      <section className="login-form-side">
        <div className="login-form-wrap">
          <div className="login-heading">
            <h2>Đăng nhập vào hệ thống</h2>
            <p>Vui lòng nhập tài khoản để tiếp tục</p>
          </div>
          <form className="login-form" onSubmit={(event) => void submit(event)}>
            {error && <div className="alert alert-error" role="alert">{error}</div>}
            <label className="field">
              <span className="login-field-label">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="7" r="3" /><path d="M5 20v-2a7 7 0 0 1 14 0v2H5Z" /></svg>
                Tên đăng nhập
              </span>
              <div className="login-input-wrap">
                <input
                  autoComplete="username"
                  required
                  value={tenDangNhap}
                  onChange={(event) => setTenDangNhap(event.target.value)}
                  placeholder="Nhập tên đăng nhập"
                />
              </div>
            </label>
            <label className="field">
              <span className="login-field-label">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 15v2" /></svg>
                Mật khẩu
              </span>
              <div className="login-input-wrap">
                <input
                  autoComplete="current-password"
                  required
                  type={showPassword ? "text" : "password"}
                  value={matKhau}
                  onChange={(event) => setMatKhau(event.target.value)}
                  placeholder="Nhập mật khẩu"
                />
                <button className="password-toggle" type="button" aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setShowPassword((visible) => !visible)}>
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" />{!showPassword && <path d="M3 3l18 18" />}</svg>
                </button>
              </div>
            </label>
            <button className="button button-primary login-submit" disabled={submitting}>
              <span aria-hidden="true">↪</span>{submitting ? "Đang xác thực..." : "Đăng nhập"}
            </button>
          </form>
          <p className="login-help"><span className="login-help-icon" aria-hidden="true">ⓘ</span>Gặp vấn đề khi đăng nhập? <a href="https://zalo.me/0974757490" target="_blank" rel="noopener noreferrer">Liên hệ quản trị viên.</a></p>
        </div>
      </section>
    </main>
  );
}
