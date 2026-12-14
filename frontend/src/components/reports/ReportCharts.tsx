/**
 * Các biểu đồ cho ReportsPage.tsx: nhập/xuất và tồn lũy kế, hàng xuất nhiều, cơ cấu giá trị tồn kho.
 * Nhận dữ liệu qua props; việc gọi API báo cáo nằm trong trang cha.
 */
import type { ReportChart, TopOutboundReport, InventoryValueReport } from "../../types";

export function TopOutboundChart({ report }: { report: TopOutboundReport }) {
  const max = Math.max(...report.sanPham.map((item) => item.soLuongXuat));
  return (
    <div className="report-top-bars" role="img" aria-label="Top 5 sản phẩm xuất kho theo số lượng">
      {report.sanPham.map((item) => (
        <div
          className="report-top-row"
          key={item.maHH}
          title={`${item.maHH} · ${item.tenHH}: ${new Intl.NumberFormat("vi-VN").format(item.soLuongXuat)} sản phẩm`}
        >
          <div className="report-top-label">
            <strong>{item.tenHH}</strong>
            <span>{item.maHH}</span>
          </div>
          <div className="report-top-track">
            <div
              className="report-top-bar"
              style={{ width: `${Math.max(3, (item.soLuongXuat / max) * 100)}%` }}
            />
          </div>
          <strong className="report-top-value">
            {new Intl.NumberFormat("vi-VN").format(item.soLuongXuat)}
          </strong>
        </div>
      ))}
    </div>
  );
}

export function InventoryValueChart({ report }: { report: InventoryValueReport }) {
  const colors = ["#1768c4", "#0d9488", "#f59e0b", "#6366f1", "#ec4899", "#64748b"];
  const money = (value: number) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
      maximumFractionDigits: 0,
    }).format(value);
  let progress = 0;
  const stops = report.theoDanhMuc.map((item, index) => {
    const start = progress;
    progress += (item.giaTri / report.tongGiaTri) * 100;
    return `${colors[index % colors.length]} ${start}% ${progress}%`;
  });
  return (
    <div className="report-value-layout">
      <div
        className="report-doughnut"
        role="img"
        aria-label={`Tổng giá trị hàng tồn kho ${money(report.tongGiaTri)}`}
        style={{ background: `conic-gradient(${stops.join(", ")})` }}
      >
        <div className="report-doughnut-center">
          <span>Tổng giá trị</span>
          <strong>{money(report.tongGiaTri)}</strong>
        </div>
      </div>
      <ul className="report-value-legend">
        {report.theoDanhMuc.map((item, index) => (
          <li key={item.maDM} title={`${item.tenDM}: ${money(item.giaTri)}`}>
            <i style={{ background: colors[index % colors.length] }} />
            <span>{item.tenDM}</span>
            <strong>{money(item.giaTri)}</strong>
            <small>
              {new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(
                (item.giaTri / report.tongGiaTri) * 100,
              )}
              %
            </small>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ReportChartView({ chart }: { chart: ReportChart }) {
  const width = Math.max(900, chart.moc.length * 47),
    height = 300,
    left = 48,
    right = 20,
    top = 20,
    bottom = 44;
  const max = Math.max(1, ...chart.moc.flatMap((point) => [point.soLuongNhap, point.soLuongXuat]));
  const cumulative = chart.moc.map((point) => point.tonKhoLuyKe);
  const stockMax = Math.max(max, ...cumulative.map((value) => Math.max(value ?? 0, 0)), 1);
  const plotWidth = width - left - right,
    plotHeight = height - top - bottom;
  const slot = plotWidth / chart.moc.length,
    barWidth = Math.min(30, slot * 0.3);
  const y = (value: number, scale = max) =>
    top + plotHeight - (Math.max(0, value) / scale) * plotHeight;
  const points = chart.moc
    .flatMap((_, index) =>
      cumulative[index] === null
        ? []
        : [`${left + slot * index + slot / 2},${y(cumulative[index]!, stockMax)}`],
    )
    .join(" ");
  return (
    <div className="report-chart-scroll">
      <svg
        className="report-chart"
        style={{ minWidth: width }}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Biểu đồ số lượng hàng nhập, xuất và tồn kho lũy kế"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((step) => (
          <g key={step}>
            <line
              x1={left}
              x2={width - right}
              y1={top + plotHeight * step}
              y2={top + plotHeight * step}
              className="chart-grid-line"
            />
            <text
              x={left - 9}
              y={top + plotHeight * step + 4}
              textAnchor="end"
              className="chart-axis-label"
            >
              {Math.round(max * (1 - step)).toLocaleString("vi-VN")}
            </text>
          </g>
        ))}
        {chart.moc.map((point, index) => {
          const center = left + slot * index + slot / 2;
          return (
            <g key={point.ngay + index}>
              <rect
                x={center - barWidth - 2}
                y={y(point.soLuongNhap)}
                width={barWidth}
                height={Math.max(0, top + plotHeight - y(point.soLuongNhap))}
                rx="4"
                className="chart-in-bar"
              >
                <title>
                  {point.nhan}: Nhập {point.soLuongNhap}
                </title>
              </rect>
              <rect
                x={center + 2}
                y={y(point.soLuongXuat)}
                width={barWidth}
                height={Math.max(0, top + plotHeight - y(point.soLuongXuat))}
                rx="4"
                className="chart-out-bar"
              >
                <title>
                  {point.nhan}: Xuất {point.soLuongXuat}
                </title>
              </rect>
              <text x={center} y={height - 15} textAnchor="middle" className="chart-axis-label">
                {point.nhan}
              </text>
            </g>
          );
        })}
        <polyline points={points} fill="none" className="chart-stock-line" />
        {chart.moc.map((_, index) => {
          const center = left + slot * index + slot / 2;
          const value = cumulative[index];
          return value === null ? null : (
            <circle
              key={`dot-${chart.moc[index].ngay}-${index}`}
              cx={center}
              cy={y(value, stockMax)}
              r="3"
              className="chart-stock-dot"
            >
              <title>
                {chart.moc[index].nhan}: Tồn lũy kế {value}
              </title>
            </circle>
          );
        })}
      </svg>
    </div>
  );
}
