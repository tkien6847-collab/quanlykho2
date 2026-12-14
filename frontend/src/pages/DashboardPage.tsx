/**
 * Trang tổng quan: các lối tắt theo vai trò, số liệu nhập/xuất/chờ duyệt và cảnh báo tồn kho.
 * Tải thống kê, hàng hóa, tồn lô; dùng utils/inventoryAlerts.ts để tính cảnh báo.
 */
import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import type { StockLot, PageId, Product, Role, WarehouseReport } from "../types";
import {
  EXPIRY_WARNING_DAYS,
  vietnamToday,
  countInventoryWarnings,
} from "../utils/inventoryAlerts";

export default function Dashboard({
  role,
  onNavigate,
}: {
  role: Role;
  onNavigate: (page: PageId) => void;
}) {
  const [dailySummary, setDailySummary] = useState({
    inbound: "—",
    outbound: "—",
    pending: "—",
    lowStock: "—",
  });
  const [summaryReady, setSummaryReady] = useState(false);
  useEffect(() => {
    if (role !== "admin" && role !== "manager") return;
    let active = true;
    const loadDailySummary = async () => {
      const [reportResult, productsResult, lotsResult] = await Promise.allSettled([
        apiRequest<WarehouseReport>("/api/thong-ke"),
        apiRequest<Product[]>("/api/hang-hoa"),
        apiRequest<StockLot[]>("/api/vi-tri-kho/ton-lo"),
      ]);
      if (!active) return;
      const report = reportResult.status === "fulfilled" ? reportResult.value : null;
      const lowStock =
        productsResult.status === "fulfilled" && lotsResult.status === "fulfilled"
          ? countInventoryWarnings(
              productsResult.value,
              lotsResult.value,
              report?.ngay ?? vietnamToday(),
            )
          : null;
      const format = new Intl.NumberFormat("vi-VN").format;
      setDailySummary({
        inbound: report ? format(report.soLuongNhapTrongNgay) : "—",
        outbound: report ? format(report.soLuongXuatTrongNgay) : "—",
        pending: typeof report?.soPhieuChoDuyet === "number" ? format(report.soPhieuChoDuyet) : "—",
        lowStock: lowStock === null ? "—" : String(lowStock),
      });
      setSummaryReady(true);
    };
    void loadDailySummary();
    return () => {
      active = false;
    };
  }, [role]);
  const cards: Record<Role, { page: PageId; icon: string; title: string; description: string }[]> =
    {
      admin: [
        {
          page: "accounts",
          icon: "♙",
          title: "Quản lý tài khoản",
          description: "Danh sách, phân quyền và tạo tài khoản quản lý.",
        },
        {
          page: "reports",
          icon: "▤",
          title: "Thống kê & báo cáo",
          description: "Theo dõi lượng hàng nhập, xuất theo ngày và tháng.",
        },
        {
          page: "audit-logs",
          icon: "◷",
          title: "Nhật ký thao tác",
          description: "Theo dõi thay đổi dữ liệu và tài khoản thực hiện.",
        },
      ],
      manager: [
        {
          page: "reports",
          icon: "▤",
          title: "Thống kê & báo cáo",
          description: "Theo dõi lượng hàng nhập, xuất theo ngày và tháng.",
        },
        {
          page: "partners",
          icon: "♧",
          title: "NCC / Khách hàng",
          description: "Danh sách và thông tin đối tác.",
        },
        {
          page: "manage-inout",
          icon: "⇅",
          title: "Quản lý nhập xuất",
          description: "Xem và duyệt phiếu nhập hoặc phiếu xuất.",
        },
        {
          page: "inventory",
          icon: "▣",
          title: "Quản lý hàng hóa",
          description: "Danh sách, thêm, sửa và xóa hàng hóa.",
        },
        {
          page: "storage",
          icon: "▤",
          title: "Vị trí lưu trữ",
          description: "Sơ đồ kệ kho và chuyển vị trí hàng hóa.",
        },
        {
          page: "categories",
          icon: "▤",
          title: "Quản lý danh mục",
          description: "Thêm và tra cứu danh mục hàng hóa.",
        },
      ],
      employee: [
        {
          page: "outbound",
          icon: "↑",
          title: "Lập phiếu xuất kho",
          description: "Tạo phiếu xuất với các dòng hàng.",
        },
        {
          page: "inbound",
          icon: "↓",
          title: "Lập phiếu nhập kho",
          description: "Tạo phiếu nhập với các dòng hàng.",
        },
        {
          page: "inventory",
          icon: "▣",
          title: "Quản lý hàng hóa",
          description: "Xem danh sách và cập nhật hàng hóa.",
        },
        {
          page: "storage",
          icon: "▤",
          title: "Vị trí lưu trữ",
          description: "Tra cứu sơ đồ kệ và hàng hóa tại từng ô.",
        },
      ],
    };
  const roleName =
    role === "admin" ? "Quản trị viên" : role === "manager" ? "Quản lý" : "Nhân viên";

  return (
    <section className="workspace-page">
      {(role === "admin" || role === "manager") && (
        <section className="daily-overview">
          <div className="section-title">
            <h2>Tổng quan theo ngày</h2>
          </div>
          <div className="daily-summary-grid">
            {[
              {
                label: "Nhập kho hôm nay",
                value: dailySummary.inbound,
                unit: "sản phẩm",
                tone: "blue",
                icon: "↓",
              },
              {
                label: "Xuất kho hôm nay",
                value: dailySummary.outbound,
                unit: "sản phẩm",
                tone: "teal",
                icon: "↑",
              },
              {
                label: "Phiếu chờ duyệt",
                value: dailySummary.pending,
                unit: "phiếu",
                tone: "violet",
                icon: "◷",
              },
              {
                label: "Cảnh báo tồn kho",
                value: dailySummary.lowStock,
                unit: "sản phẩm",
                tone: "amber",
                icon: "!",
              },
            ].map((item) => (
              <article className="daily-summary-card" key={item.label}>
                <span className={`daily-summary-icon ${item.tone}`}>{item.icon}</span>
                <span className="daily-summary-label">{item.label}</span>
                <strong>{summaryReady ? item.value : "…"}</strong>
                <small>{item.value !== "—" ? item.unit : ""}</small>
              </article>
            ))}
          </div>
          <p className="daily-summary-note">
            Cảnh báo tồn kho: mặt hàng còn tối đa 5 sản phẩm hoặc có lô còn hàng hết hạn trong{" "}
            {EXPIRY_WARNING_DAYS} ngày tới, bao gồm lô đã hết hạn.
          </p>
        </section>
      )}
      <section className="feature-section">
        <div className="section-title">
          <div>
            <h2>Chức năng</h2>
          </div>
          <span className="role-pill">{roleName}</span>
        </div>
        <div className="feature-grid">
          {cards[role].map((card, index) => (
            <button className="feature-card" key={card.page} onClick={() => onNavigate(card.page)}>
              <span className={`feature-icon feature-icon-${index % 4}`}>{card.icon}</span>
              <strong>{card.title}</strong>
              <span>{card.description}</span>
            </button>
          ))}
        </div>
      </section>
    </section>
  );
}
