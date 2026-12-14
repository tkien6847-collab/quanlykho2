/**
 * Màn hình báo cáo: thống kê nhập/xuất, lọc thời gian/danh mục, hàng xuất nhiều và giá trị tồn kho.
 * Gọi nhóm API /api/thong-ke; phần vẽ biểu đồ nằm trong components/reports/ReportCharts.tsx.
 */
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiRequest } from "../services/api";
import type {
  WarehouseReport,
  ReportFilterResult,
  ReportChart,
  TopOutboundReport,
  InventoryValueReport,
  Category,
} from "../types";
import {
  ReportChartView,
  TopOutboundChart,
  InventoryValueChart,
} from "../components/reports/ReportCharts";

// Báo cáo tổng hợp, kết quả lọc và dữ liệu biểu đồ được giữ riêng để cập nhật theo từng yêu cầu.
export default function ReportsPage() {
  const [report, setReport] = useState<WarehouseReport | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filter, setFilter] = useState({ tuNgay: "", denNgay: "", thang: "", maDM: "" });
  const [applied, setApplied] = useState<ReportFilterResult | null>(null);
  const [chartMode, setChartMode] = useState("7-ngay");
  const [chartDate, setChartDate] = useState(() => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  });
  const [chart, setChart] = useState<ReportChart | null>(null);
  const [topOutbound, setTopOutbound] = useState<TopOutboundReport | null>(null);
  const [inventoryValue, setInventoryValue] = useState<InventoryValueReport | null>(null);
  const [extraError, setExtraError] = useState("");
  const [extraLoaded, setExtraLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setReport(await apiRequest<WarehouseReport>("/api/thong-ke"));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tải thống kê.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void apiRequest<Category[]>("/api/danh-muc")
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    void Promise.allSettled([
      apiRequest<TopOutboundReport>("/api/thong-ke/top-san-pham-xuat").then(setTopOutbound),
      apiRequest<InventoryValueReport>("/api/thong-ke/gia-tri-ton-kho").then(setInventoryValue),
    ]).then((results) => {
      if (results.some((result) => result.status === "rejected"))
        setExtraError("Không thể tải một số biểu đồ báo cáo.");
      setExtraLoaded(true);
    });
  }, []);

  const searchReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearching(true);
    setError("");
    const params = new URLSearchParams();
    if (filter.tuNgay) params.set("tuNgay", filter.tuNgay);
    if (filter.denNgay) params.set("denNgay", filter.denNgay);
    if (filter.thang) {
      const [year, month] = filter.thang.split("-").map(Number);
      params.set("tuNgay", `${filter.thang}-01`);
      params.set(
        "denNgay",
        `${filter.thang}-${String(new Date(year, month, 0).getDate()).padStart(2, "0")}`,
      );
    }
    if (filter.maDM) params.set("maDM", filter.maDM);
    try {
      setApplied(
        await apiRequest<ReportFilterResult>(`/api/thong-ke/bao-cao?${params.toString()}`),
      );
      try {
        setTopOutbound(
          await apiRequest<TopOutboundReport>(
            `/api/thong-ke/top-san-pham-xuat?${params.toString()}`,
          ),
        );
        setExtraError("");
      } catch {
        setTopOutbound(null);
        setExtraError("Không thể tải Top sản phẩm xuất kho.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể lọc báo cáo.");
    } finally {
      setSearching(false);
    }
  };

  const loadChart = useCallback(async () => {
    const params = new URLSearchParams({ cheDo: chartMode });
    if (chartMode === "ngay") params.set("ngay", chartDate);
    try {
      setChart(await apiRequest<ReportChart>(`/api/thong-ke/bieu-do?${params.toString()}`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tải biểu đồ.");
    }
  }, [chartMode, chartDate]);
  useEffect(() => {
    void loadChart();
  }, [loadChart]);

  const formatQuantity = (quantity: number) => new Intl.NumberFormat("vi-VN").format(quantity);
  const monthLabel = report
    ? new Date(`${report.thang}-01T00:00:00`).toLocaleDateString("vi-VN", {
        month: "long",
        year: "numeric",
      })
    : "";

  const dailyInbound = applied
    ? applied.tuNgay === applied.denNgay
      ? applied.soLuongNhap
      : 0
    : (report?.soLuongNhapTrongNgay ?? 0);
  const dailyOutbound = applied
    ? applied.tuNgay === applied.denNgay
      ? applied.soLuongXuat
      : 0
    : (report?.soLuongXuatTrongNgay ?? 0);
  const monthlyInbound = applied ? applied.soLuongNhap : (report?.soLuongNhapTrongThang ?? 0);
  const monthlyOutbound = applied ? applied.soLuongXuat : (report?.soLuongXuatTrongThang ?? 0);

  return (
    <section className="workspace-page">
      <section className="panel data-panel report-summary-panel">
        <div className="panel-heading">
          <div>
            <h2>Báo cáo nhập / xuất</h2>
            <p>Lọc số liệu theo ngày, tháng và danh mục.</p>
          </div>
        </div>
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}
        <form className="report-filter-form" onSubmit={(event) => void searchReport(event)}>
          <label className="field">
            <span>Từ ngày</span>
            <input
              type="date"
              value={filter.tuNgay}
              disabled={Boolean(filter.thang)}
              onChange={(event) =>
                setFilter((current) => ({ ...current, tuNgay: event.target.value, thang: "" }))
              }
            />
          </label>
          <label className="field">
            <span>Đến ngày</span>
            <input
              type="date"
              value={filter.denNgay}
              disabled={Boolean(filter.thang)}
              onChange={(event) =>
                setFilter((current) => ({ ...current, denNgay: event.target.value, thang: "" }))
              }
            />
          </label>
          <label className="field">
            <span>Tên danh mục</span>
            <select
              value={filter.maDM}
              onChange={(event) =>
                setFilter((current) => ({ ...current, maDM: event.target.value }))
              }
            >
              <option value="">Tất cả danh mục</option>
              {categories.map((category) => (
                <option key={category.maDM} value={category.maDM}>
                  {category.tenDM}
                </option>
              ))}
            </select>
          </label>
          <div className="report-filter-actions">
            <button className="button button-primary" type="submit" disabled={searching}>
              {searching ? "Đang tìm..." : "Tìm kiếm"}
            </button>
            <button
              className="button button-secondary"
              type="button"
              onClick={() => {
                setFilter({ tuNgay: "", denNgay: "", thang: "", maDM: "" });
                setApplied(null);
                void apiRequest<TopOutboundReport>("/api/thong-ke/top-san-pham-xuat")
                  .then(setTopOutbound)
                  .catch(() => setExtraError("Không thể tải Top sản phẩm xuất."));
              }}
            >
              Xóa bộ lọc
            </button>
          </div>
        </form>
        {loading ? (
          <div className="loading-state">Đang tải thống kê...</div>
        ) : (
          <>
            <div className="report-grid report-grid-two-rows">
              <article className="report-card">
                <span>Nhập trong ngày · {report?.ngay}</span>
                <strong>{formatQuantity(dailyInbound)}</strong>
                <small>sản phẩm</small>
              </article>
              <article className="report-card">
                <span>Xuất trong ngày · {report?.ngay}</span>
                <strong>{formatQuantity(dailyOutbound)}</strong>
                <small>sản phẩm</small>
              </article>
              <article className="report-card">
                <span>Nhập trong tháng · {filter.thang || monthLabel}</span>
                <strong>{formatQuantity(monthlyInbound)}</strong>
                <small>sản phẩm</small>
              </article>
              <article className="report-card">
                <span>Xuất trong tháng · {filter.thang || monthLabel}</span>
                <strong>{formatQuantity(monthlyOutbound)}</strong>
                <small>sản phẩm</small>
              </article>
            </div>
            <div className="table-wrap report-category-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Danh mục</th>
                    <th>Nhập</th>
                    <th>Xuất</th>
                  </tr>
                </thead>
                <tbody>
                  {applied?.theoDanhMuc.map((row) => (
                    <tr key={row.maDM}>
                      <th scope="row">{row.tenDM}</th>
                      <td>{formatQuantity(row.soLuongNhap)}</td>
                      <td>{formatQuantity(row.soLuongXuat)}</td>
                    </tr>
                  ))}
                  {(!applied || applied.theoDanhMuc.length === 0) && (
                    <tr>
                      <td colSpan={3} className="report-empty-row">
                        {applied
                          ? "Không có dữ liệu cho bộ lọc này."
                          : "Chọn bộ lọc và nhấn Tìm kiếm để xem thông tin nhập xuất."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
      <section className="panel data-panel report-chart-panel">
        <div className="panel-heading">
          <div>
            <h2>Biểu đồ thống kê nhập xuất kho</h2>
            <p>So sánh lượng nhập, xuất và tồn kho lũy kế.</p>
          </div>
        </div>
        <div className="report-chart-toolbar">
          <div className="report-period-buttons">
            {[
              ["ngay", "Ngày"],
              ["7-ngay", "7 ngày gần nhất"],
              ["30-ngay", "30 ngày gần nhất"],
              ["12-thang", "12 tháng từ hiện tại"],
            ].map(([mode, label]) => (
              <button
                type="button"
                key={mode}
                className={`button ${chartMode === mode ? "button-primary" : "button-secondary"}`}
                onClick={() => setChartMode(mode)}
              >
                {label}
              </button>
            ))}
          </div>
          {chartMode === "ngay" && (
            <label className="field">
              <span>Chọn ngày</span>
              <input
                type="date"
                value={chartDate}
                onChange={(event) => setChartDate(event.target.value)}
              />
            </label>
          )}
        </div>
        {chart?.moc.length ? (
          <ReportChartView chart={chart} />
        ) : (
          <div className="loading-state">Đang tải biểu đồ...</div>
        )}
        <div className="report-chart-legend">
          <span>
            <i className="legend-in" />
            Nhập kho
          </span>
          <span>
            <i className="legend-out" />
            Xuất kho
          </span>
          <span>
            <i className="legend-stock" />
            Tồn kho lũy kế
          </span>
        </div>
      </section>
      {extraError && (
        <div className="alert alert-error" role="alert">
          {extraError}
        </div>
      )}
      <div className="report-insight-grid">
        <section className="panel data-panel report-insight-panel">
          <div className="panel-heading">
            <div>
              <h2>Top sản phẩm xuất kho nhiều nhất</h2>
              <p>
                {topOutbound
                  ? `${topOutbound.tuNgay} – ${topOutbound.denNgay} · Top 5 theo số lượng xuất`
                  : "30 ngày gần nhất · Top 5 theo số lượng xuất"}
              </p>
            </div>
          </div>
          {topOutbound === null ? (
            <div className="report-insight-empty">
              {extraLoaded ? "Không thể tải dữ liệu sản phẩm xuất kho." : "Đang tải biểu đồ..."}
            </div>
          ) : topOutbound.sanPham.length === 0 ? (
            <div className="report-insight-empty">
              Không có sản phẩm xuất kho trong khoảng thời gian này.
            </div>
          ) : (
            <TopOutboundChart report={topOutbound} />
          )}
        </section>
        <section className="panel data-panel report-insight-panel">
          <div className="panel-heading">
            <div>
              <h2>Giá trị hàng tồn kho</h2>
              <p>Theo danh mục · Tồn kho hiện tại</p>
            </div>
          </div>
          {inventoryValue === null ? (
            <div className="report-insight-empty">
              {extraLoaded ? "Không thể tải giá trị hàng tồn kho." : "Đang tải biểu đồ..."}
            </div>
          ) : inventoryValue.theoDanhMuc.length === 0 ? (
            <div className="report-insight-empty">Chưa có hàng tồn kho được định giá.</div>
          ) : (
            <InventoryValueChart report={inventoryValue} />
          )}
          {inventoryValue && inventoryValue.soLuongChuaCoGiaVon > 0 && (
            <p className="report-cost-note">
              {formatQuantity(inventoryValue.soLuongChuaCoGiaVon)} đơn vị tồn chưa có giá vốn, chưa
              tính vào tổng giá trị.
            </p>
          )}
        </section>
      </div>
    </section>
  );
}
