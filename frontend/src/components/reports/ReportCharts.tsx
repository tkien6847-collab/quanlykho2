/**
 * Các biểu đồ cho ReportsPage.tsx: nhập/xuất và tồn lũy kế, hàng xuất nhiều, cơ cấu giá trị tồn kho.
 * Nhận dữ liệu qua props; việc gọi API báo cáo nằm trong trang cha.
 */
import type { ReportChart, TopOutboundReport, InventoryValueReport } from "../../types";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function TopOutboundChart({ report }: { report: TopOutboundReport }) {
  const max = Math.max(1, ...report.sanPham.map((item) => item.soLuongXuat));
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
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={[{ amount: item.soLuongXuat }]} layout="vertical" margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                <XAxis type="number" domain={[0, max]} hide />
                <YAxis type="category" dataKey="amount" hide />
                <Bar dataKey="amount" fill="#1768c4" radius={5} isAnimationActive={false} barSize={20} />
              </ComposedChart>
            </ResponsiveContainer>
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
  const data = report.theoDanhMuc.map((item, index) => ({
    name: item.tenDM,
    value: item.giaTri,
    fill: colors[index % colors.length],
  }));
  return (
    <div className="report-value-layout">
      <div
        className="report-doughnut"
        role="img"
        aria-label={`Tổng giá trị hàng tồn kho ${money(report.tongGiaTri)}`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="67%" outerRadius="100%" startAngle={90} endAngle={-270} paddingAngle={0} stroke="none" isAnimationActive={false} />
          </PieChart>
        </ResponsiveContainer>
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
  const width = Math.max(900, chart.moc.length * 47);
  const data = chart.moc.map((point, index) => ({ ...point, index }));
  const format = (value: number) => value.toLocaleString("vi-VN");
  return (
    <div className="report-chart-scroll" role="img" aria-label="Biểu đồ số lượng hàng nhập, xuất và tồn kho lũy kế">
      <div className="report-chart" style={{ minWidth: width, height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 20, right: 20, bottom: 12, left: 12 }} barGap={4}>
            <CartesianGrid vertical={false} stroke="#e9ecf2" />
            <XAxis dataKey="index" type="category" tickFormatter={(index: number) => data[index]?.nhan ?? ""} tick={{ fill: "#9299a8", fontSize: 11 }} axisLine={false} tickLine={false} dy={10} interval={0} />
            <YAxis domain={[0, "dataMax"]} allowDecimals={false} tickFormatter={format} tick={{ fill: "#9299a8", fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
            <Tooltip labelFormatter={(_, payload) => payload[0]?.payload?.nhan ?? ""} formatter={(value, name) => [format(Number(value)), name]} />
            <Bar dataKey="soLuongNhap" name="Nhập kho" fill="#0d9488" radius={[4, 4, 0, 0]} maxBarSize={30} isAnimationActive={false} />
            <Bar dataKey="soLuongXuat" name="Xuất kho" fill="#f07820" radius={[4, 4, 0, 0]} maxBarSize={30} isAnimationActive={false} />
            <Line dataKey="tonKhoLuyKe" name="Tồn kho lũy kế" stroke="#d6b54b" strokeWidth={3} dot={{ r: 4, fill: "#d6b54b", stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 5 }} connectNulls={false} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
