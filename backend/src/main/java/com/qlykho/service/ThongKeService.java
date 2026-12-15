package com.qlykho.service;

import com.qlykho.dto.ThongKeResponse;
import com.qlykho.dto.ThongKeBaoCaoResponse;
import com.qlykho.dto.ThongKeBieuDoResponse;
import com.qlykho.dto.TopSanPhamXuatResponse;
import com.qlykho.dto.GiaTriTonKhoResponse;
import com.qlykho.entity.HangHoa;
import com.qlykho.entity.DongNhapKho;
import com.qlykho.repository.DongNhapKhoRepository;
import com.qlykho.repository.ChiTietPhieuXuatRepository;
import com.qlykho.repository.HangHoaRepository;
import com.qlykho.repository.DanhMucRepository;
import com.qlykho.repository.PhieuNhapRepository;
import com.qlykho.repository.PhieuXuatRepository;
import com.qlykho.repository.TonLoRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
public class ThongKeService {
    private static final ZoneId VIETNAM_TIME_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final String PENDING_STATUS = "Chờ duyệt";

    private final DongNhapKhoRepository dongNhapKhoRepository;
    private final ChiTietPhieuXuatRepository chiTietPhieuXuatRepository;
    private final PhieuNhapRepository phieuNhapRepository;
    private final PhieuXuatRepository phieuXuatRepository;
    private final HangHoaRepository hangHoaRepository;
    private final DanhMucRepository danhMucRepository;
    private final TonLoRepository tonLoRepository;

    public ThongKeService(
            DongNhapKhoRepository dongNhapKhoRepository,
            ChiTietPhieuXuatRepository chiTietPhieuXuatRepository,
            PhieuNhapRepository phieuNhapRepository,
            PhieuXuatRepository phieuXuatRepository,
            HangHoaRepository hangHoaRepository,
            DanhMucRepository danhMucRepository,
            TonLoRepository tonLoRepository
    ) {
        this.dongNhapKhoRepository = dongNhapKhoRepository;
        this.chiTietPhieuXuatRepository = chiTietPhieuXuatRepository;
        this.phieuNhapRepository = phieuNhapRepository;
        this.phieuXuatRepository = phieuXuatRepository;
        this.hangHoaRepository = hangHoaRepository;
        this.danhMucRepository = danhMucRepository;
        this.tonLoRepository = tonLoRepository;
    }

    public TopSanPhamXuatResponse layTopSanPhamXuat(LocalDate tuNgay, LocalDate denNgay, Integer maDM) {
        LocalDate end = denNgay == null ? LocalDate.now(VIETNAM_TIME_ZONE) : denNgay;
        LocalDate start = tuNgay == null ? end.minusDays(29) : tuNgay;
        if (start.isAfter(end)) throw new IllegalArgumentException("Từ ngày không được sau đến ngày.");
        Map<String, HangHoa> products = hangHoaRepository.findAll().stream()
                .collect(Collectors.toMap(HangHoa::getMaHH, product -> product));
        List<TopSanPhamXuatResponse.SanPham> top = chiTietPhieuXuatRepository
                .sumQuantityByProductAndDateRange(start, end).stream()
                .filter(row -> products.containsKey((String) row[0]))
                .filter(row -> maDM == null || maDM.equals(products.get((String) row[0]).getMaDM()))
                .map(row -> new TopSanPhamXuatResponse.SanPham((String) row[0],
                        products.get((String) row[0]).getTenHH(), ((Number) row[1]).longValue()))
                .sorted(Comparator.comparingLong(TopSanPhamXuatResponse.SanPham::soLuongXuat).reversed()
                        .thenComparing(TopSanPhamXuatResponse.SanPham::maHH))
                .limit(5).toList();
        return new TopSanPhamXuatResponse(start, end, top);
    }

    public GiaTriTonKhoResponse layGiaTriTonKho() {
        var lots = tonLoRepository.findByConLaiGreaterThan(0);
        var lineIds = lots.stream().map(lot -> lot.getMaDong()).filter(Objects::nonNull).distinct().toList();
        Map<Long, DongNhapKho> lines = dongNhapKhoRepository.findAllById(lineIds).stream()
                .collect(Collectors.toMap(DongNhapKho::getMaDong, line -> line));
        Map<String, HangHoa> products = hangHoaRepository.findAll().stream()
                .collect(Collectors.toMap(HangHoa::getMaHH, product -> product));
        Map<Integer, String> names = new HashMap<>();
        danhMucRepository.findAll().forEach(category -> names.put(category.getMaDM(), category.getTenDM()));
        Map<Integer, BigDecimal> values = new HashMap<>();
        long unpriced = 0;
        Map<String, Long> quantityByProduct = new HashMap<>();
        for (var lot : lots) {
            quantityByProduct.merge(lot.getMaHH(), lot.getConLai().longValue(), Long::sum);
            DongNhapKho line = lines.get(lot.getMaDong());
            HangHoa product = products.get(lot.getMaHH());
            if (line == null || line.getDonGiaNhap() == null || product == null
                    || !Objects.equals(line.getMaHH(), lot.getMaHH())) {
                unpriced += lot.getConLai();
                continue;
            }
            BigDecimal value = line.getDonGiaNhap().multiply(BigDecimal.valueOf(lot.getConLai()));
            values.merge(product.getMaDM(), value, BigDecimal::add);
        }
        for (HangHoa product : products.values()) {
            long current = product.getSoLuongTon() == null ? 0 : product.getSoLuongTon();
            unpriced += Math.max(0, current - quantityByProduct.getOrDefault(product.getMaHH(), 0L));
        }
        List<GiaTriTonKhoResponse.DanhMuc> categories = values.entrySet().stream()
                .filter(entry -> entry.getValue().signum() > 0)
                .map(entry -> new GiaTriTonKhoResponse.DanhMuc(entry.getKey(),
                        names.getOrDefault(entry.getKey(), "Danh mục #" + entry.getKey()), entry.getValue()))
                .sorted(Comparator.comparing(GiaTriTonKhoResponse.DanhMuc::giaTri).reversed())
                .toList();
        BigDecimal total = values.values().stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        return new GiaTriTonKhoResponse(total, unpriced, categories);
    }

    public ThongKeResponse layThongKeHienTai() {
        LocalDate today = LocalDate.now(VIETNAM_TIME_ZONE);
        YearMonth currentMonth = YearMonth.from(today);
        LocalDate firstDayOfMonth = currentMonth.atDay(1);

        return new ThongKeResponse(
                today,
                currentMonth.toString(),
                zeroIfNull(dongNhapKhoRepository.sumQuantityByDate(today)),
                zeroIfNull(chiTietPhieuXuatRepository.sumQuantityByDate(today)),
                zeroIfNull(dongNhapKhoRepository.sumQuantityByDateRange(firstDayOfMonth, today)),
                zeroIfNull(chiTietPhieuXuatRepository.sumQuantityByDateRange(firstDayOfMonth, today)),
                phieuNhapRepository.countByTrangThaiIgnoreCase(PENDING_STATUS)
                        + phieuXuatRepository.countByTrangThaiIgnoreCase(PENDING_STATUS)
        );
    }

    public ThongKeBaoCaoResponse layBaoCao(LocalDate tuNgay, LocalDate denNgay, Integer maDM) {
        LocalDate end = denNgay == null ? LocalDate.now(VIETNAM_TIME_ZONE) : denNgay;
        LocalDate start = tuNgay == null ? end : tuNgay;
        if (start.isAfter(end)) throw new IllegalArgumentException("Từ ngày không được sau đến ngày.");

        Map<String, Long> inboundByProduct = sumByProduct(dongNhapKhoRepository.sumQuantityByProductAndDateRange(start, end));
        Map<String, Long> outboundByProduct = sumByProduct(chiTietPhieuXuatRepository.sumQuantityByProductAndDateRange(start, end));
        Map<String, HangHoa> products = new HashMap<>();
        hangHoaRepository.findAll().forEach(product -> products.put(product.getMaHH(), product));

        Map<Integer, long[]> categoryTotals = new LinkedHashMap<>();
        long inbound = 0;
        long outbound = 0;
        for (String productId : union(inboundByProduct, outboundByProduct)) {
            HangHoa product = products.get(productId);
            if (product == null || (maDM != null && !maDM.equals(product.getMaDM()))) continue;
            long in = inboundByProduct.getOrDefault(productId, 0L);
            long out = outboundByProduct.getOrDefault(productId, 0L);
            inbound += in;
            outbound += out;
            long[] totals = categoryTotals.computeIfAbsent(product.getMaDM(), ignored -> new long[2]);
            totals[0] += in;
            totals[1] += out;
        }
        Map<Integer, String> categoryNames = new HashMap<>();
        danhMucRepository.findAll().forEach(category -> categoryNames.put(category.getMaDM(), category.getTenDM()));
        List<ThongKeBaoCaoResponse.ThongKeTheoDanhMuc> categories = categoryTotals.entrySet().stream()
                .map(entry -> new ThongKeBaoCaoResponse.ThongKeTheoDanhMuc(entry.getKey(),
                        categoryNames.getOrDefault(entry.getKey(), "Danh mục #" + entry.getKey()), entry.getValue()[0], entry.getValue()[1]))
                .toList();
        return new ThongKeBaoCaoResponse(start, end, inbound, outbound, categories,
                phieuNhapRepository.countApprovedByDateRangeAndCategory(start, end, maDM),
                phieuXuatRepository.countApprovedByDateRangeAndCategory(start, end, maDM));
    }

    public ThongKeBieuDoResponse layBieuDo(String cheDo, LocalDate ngayChon, String thangChon) {
        LocalDate today = LocalDate.now(VIETNAM_TIME_ZONE);
        String mode = cheDo == null ? "7-ngay" : cheDo;
        LocalDate end = today;
        LocalDate start;
        switch (mode) {
            case "ngay" -> { start = ngayChon == null ? today : ngayChon; end = start; }
            case "30-ngay" -> start = end.minusDays(29);
            case "12-thang" -> { start = today.withDayOfMonth(1); end = start.plusMonths(12).minusDays(1); }
            case "thang" -> {
                YearMonth selected = thangChon == null || thangChon.isBlank() ? YearMonth.from(today) : YearMonth.parse(thangChon);
                start = selected.atDay(1); end = selected.atEndOfMonth();
            }
            default -> { mode = "7-ngay"; start = end.minusDays(6); }
        }
        LocalDate queryStart = start;
        Map<LocalDate, Long> inbound = sumByDate(dongNhapKhoRepository.sumQuantityByEachDate(queryStart, end));
        Map<LocalDate, Long> outbound = sumByDate(chiTietPhieuXuatRepository.sumQuantityByEachDate(queryStart, end));
        List<ThongKeBieuDoResponse.MocThongKe> points = new ArrayList<>();
        DateTimeFormatter monthFormatter = DateTimeFormatter.ofPattern("MM/yy");
        DateTimeFormatter dayFormatter = DateTimeFormatter.ofPattern("dd/MM");
        long stock = zeroIfNull(hangHoaRepository.findAll().stream().map(HangHoa::getSoLuongTon).filter(java.util.Objects::nonNull).mapToLong(Integer::longValue).sum());
        stock -= zeroIfNull(dongNhapKhoRepository.sumQuantityFromDate(start));
        stock += zeroIfNull(chiTietPhieuXuatRepository.sumQuantityFromDate(start));
        for (LocalDate date = start; !date.isAfter(end); date = mode.equals("12-thang") ? date.plusMonths(1).withDayOfMonth(1) : date.plusDays(1)) {
            LocalDate pointDate = mode.equals("12-thang") ? date.withDayOfMonth(1) : date;
            LocalDate periodEnd = mode.equals("12-thang") ? pointDate.withDayOfMonth(1).plusMonths(1).minusDays(1) : pointDate;
            long in = inbound.entrySet().stream().filter(entry -> !entry.getKey().isBefore(pointDate) && !entry.getKey().isAfter(periodEnd)).mapToLong(Map.Entry::getValue).sum();
            long out = outbound.entrySet().stream().filter(entry -> !entry.getKey().isBefore(pointDate) && !entry.getKey().isAfter(periodEnd)).mapToLong(Map.Entry::getValue).sum();
            stock += in - out;
            String label = mode.equals("12-thang") ? pointDate.format(monthFormatter) : pointDate.format(dayFormatter);
            Long stockAtPoint = mode.equals("12-thang") && pointDate.isAfter(today.withDayOfMonth(1)) ? null : stock;
            points.add(new ThongKeBieuDoResponse.MocThongKe(pointDate, label, in, out, stockAtPoint));
        }
        return new ThongKeBieuDoResponse(mode, points);
    }

    private Map<String, Long> sumByProduct(List<Object[]> rows) {
        Map<String, Long> result = new HashMap<>();
        rows.forEach(row -> result.put((String) row[0], ((Number) row[1]).longValue()));
        return result;
    }

    private Map<LocalDate, Long> sumByDate(List<Object[]> rows) {
        Map<LocalDate, Long> result = new HashMap<>();
        rows.forEach(row -> result.put((LocalDate) row[0], ((Number) row[1]).longValue()));
        return result;
    }

    private java.util.Set<String> union(Map<String, Long> first, Map<String, Long> second) {
        java.util.Set<String> result = new java.util.HashSet<>(first.keySet());
        result.addAll(second.keySet());
        return result;
    }

    private Long zeroIfNull(Long quantity) {
        return quantity == null ? 0L : quantity;
    }
}
