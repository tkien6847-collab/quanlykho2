/**
 * Menu bên trái theo vai trò admin/quản lý/nhân viên và trạng thái trang đang chọn.
 * getNavigation() cung cấp danh sách trang cho App.tsx kiểm tra điều hướng.
 */
import type { NavigationItem, PageId, Role } from "../types";

interface SidebarProps {
  role: Role;
  activePage: PageId;
  isOpen: boolean;
  onNavigate: (page: PageId) => void;
  onClose: () => void;
}

// Nguồn menu theo vai trò, cũng được App dùng để kiểm tra trang được phép điều hướng.
const navigationByRole: Record<Role, NavigationItem[]> = {
  admin: [
    { id: "dashboard", label: "Tổng quan", icon: "▦", group: "TỔNG QUAN" },
    { id: "accounts", label: "Quản lý tài khoản", icon: "♙", group: "QUẢN TRỊ" },
    { id: "audit-logs", label: "Nhật ký thao tác", icon: "◷", group: "QUẢN TRỊ" },
    { id: "reports", label: "Thống kê & báo cáo", icon: "▤", group: "QUẢN TRỊ" },
  ],
  manager: [
    { id: "dashboard", label: "Tổng quan", icon: "▦", group: "TỔNG QUAN" },
    { id: "partners", label: "NCC / Khách hàng", icon: "♧", group: "KHO HÀNG" },
    { id: "manage-inout", label: "Quản lý nhập xuất", icon: "⇅", group: "KHO HÀNG" },
    { id: "inventory", label: "Quản lý hàng hóa", icon: "▣", group: "KHO HÀNG" },
    { id: "storage", label: "Vị trí lưu trữ", icon: "▤", group: "KHO HÀNG" },
    { id: "categories", label: "Quản lý danh mục", icon: "▦", group: "KHO HÀNG" },
    { id: "reports", label: "Thống kê & báo cáo", icon: "◔", group: "KHO HÀNG" },
  ],
  employee: [
    { id: "dashboard", label: "Tổng quan", icon: "▦", group: "TỔNG QUAN" },
    { id: "outbound", label: "Lập phiếu xuất kho", icon: "↑", group: "NGHIỆP VỤ" },
    { id: "inbound", label: "Lập phiếu nhập kho", icon: "↓", group: "NGHIỆP VỤ" },
    { id: "inventory", label: "Danh sách hàng hóa", icon: "▣", group: "NGHIỆP VỤ" },
    { id: "storage", label: "Vị trí kho", icon: "▤", group: "NGHIỆP VỤ" },
  ],
};

export function getNavigation(role: Role) {
  return navigationByRole[role];
}

export default function Sidebar({ role, activePage, isOpen, onNavigate, onClose }: SidebarProps) {
  const items = navigationByRole[role];
  const groups = [...new Set(items.map((item) => item.group))];

  return (
    <>
      {isOpen && <button className="sidebar-backdrop" aria-label="Đóng menu" onClick={onClose} />}
      <aside className={`sidebar ${isOpen ? "sidebar-open" : ""}`}>
        <a
          className="brand"
          href="#"
          onClick={(event) => {
            event.preventDefault();
            onNavigate("dashboard");
          }}
        >
          <span className="brand-mark">K</span>
          <span className="brand-copy">
            <strong>KhoFlow</strong>
            <small>WAREHOUSE SYSTEM</small>
          </span>
        </a>
        <div className="workspace-badge">
          <span className="workspace-dot" />
          <span>Kho hàng</span>
          <span className="workspace-chevron">⌄</span>
        </div>
        <nav className="sidebar-nav" aria-label="Điều hướng chính">
          {groups.map((group) => (
            <div className="nav-group" key={group}>
              <p className="nav-heading">{group}</p>
              {items
                .filter((item) => item.group === group)
                .map((item) => (
                  <button
                    className={`nav-item ${activePage === item.id ? "nav-item-active" : ""}`}
                    key={item.id}
                    onClick={() => {
                      onNavigate(item.id);
                      onClose();
                    }}//nhận cú bấm để điều hướng trang quản lý tài khoản 
                  >
                    <span className="nav-icon">{item.icon}</span>
                    <span>{item.label}</span>
                    {activePage === item.id && <span className="nav-active-mark" />}
                  </button>
                ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="support-card">
            <span className="support-title">Hỗ trợ kỹ thuật</span>
            <a
              className="support-link"
              href="https://zalo.me/0974757490"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Liên hệ hỗ trợ kỹ thuật qua Zalo"
            >
              <span className="support-link-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" focusable="false">
                  <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
                </svg>
              </span>
              <span>Zalo Admin: 0974.757.490</span>
            </a>
          </div>
        </div>
      </aside>
    </>
  );
}
