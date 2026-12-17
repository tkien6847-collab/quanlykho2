package com.qlykho.service;

import com.qlykho.dto.*;
import com.qlykho.entity.*;
import com.qlykho.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import static com.qlykho.service.QuyTrinhKho.*;

@Service
@Transactional(isolation = Isolation.READ_COMMITTED)
public class PhieuXuatService {
    private final PhieuXuatRepository documents;
    private final ChiTietPhieuXuatRepository details;
    private final HangHoaRepository products;
    private final QuyTrinhKho rules;
    private final SoKho ledger;
    private final DongLayHangRepository picks;
    private final NhatKyThaoTacService auditLogs;
    private final MaPhieuService maPhieuService;
    private final NhanVienRepository staffRepository;

    public PhieuXuatService(PhieuXuatRepository documents, ChiTietPhieuXuatRepository details,
            HangHoaRepository products, QuyTrinhKho rules, SoKho ledger, DongLayHangRepository picks,
            NhatKyThaoTacService auditLogs, MaPhieuService maPhieuService,
            NhanVienRepository staffRepository) {
        this.documents = documents;
        this.details = details;
        this.products = products;
        this.rules = rules;
        this.ledger = ledger;
        this.picks = picks;
        this.auditLogs = auditLogs;
        this.maPhieuService = maPhieuService;
        this.staffRepository = staffRepository;
    }

    public List<PhieuXuat> layDanhSachPhieuXuat() {
        List<PhieuXuat> list = documents.findAll();
        Map<Integer, NhanVien> names = new HashMap<>();
        staffRepository.findAllById(list.stream().map(PhieuXuat::getMaNV).filter(Objects::nonNull).distinct().toList())
                .forEach(person -> names.put(person.getMaNV(), person));
        list.forEach(document -> {
            NhanVien person = names.get(document.getMaNV());
            if (person != null) {
                document.setTenNguoiLap(person.getHoTen());
                document.setSoNguoiLap(person.getMaNV());
            }
        });
        return list;
    }

    private PhieuXuat lock(Integer id) {
        return documents.lockById(id).orElseThrow(() -> new NoSuchElementException("Không tìm thấy phiếu."));
    }

    public PhieuXuat luu(Integer id, TaoPhieuXuatRequest request, Integer staff) {
        PhieuXuat issue = id == null ? new PhieuXuat() : lock(id);
        Map<String, Object> oldData = id == null ? null : snapshot(issue, details.findById_MaPX(id));
        if (id != null) requireEditable(issue, staff);
        String kind = request.loai() == null ? BAN : request.loai();
        rules.validateHeader(false, kind, request.maNCC(), request.maKH(), request.khoDoiUng(), request.ngayXuat(), request.ghiChu());
        require(request.chiTiet() != null && !request.chiTiet().isEmpty(), "Phiếu cần ít nhất một dòng yêu cầu xuất.");
        require((request.nguoiNhanHang() == null || request.nguoiNhanHang().length() <= 100)
                && (request.diaChiGiao() == null || request.diaChiGiao().length() <= 200), "Thông tin giao hàng quá dài.");
        issue.setNguoiNhanHang(request.nguoiNhanHang());
        issue.setDiaChiGiao(request.diaChiGiao());
        issue.setMaNV(staff);
        staffRepository.findById(staff).ifPresent(person -> {
            issue.setTenNguoiLap(person.getHoTen());
            issue.setSoNguoiLap(person.getMaNV());
        });
        issue.setLoai(kind);
        issue.setNgayXuat(request.ngayXuat());
        if (id == null) issue.setMaPhieu(maPhieuService.next("PX", request.ngayXuat()));
        issue.setGhiChu(request.ghiChu());
        issue.setMaKH(BAN.equals(kind) ? request.maKH() : null);
        issue.setMaNCC(TRA_NCC.equals(kind) ? request.maNCC() : null);
        issue.setKhoDoiUng(CHUYEN.equals(kind) ? request.khoDoiUng().strip() : null);
        issue.setTrangThai(DANG_LAY);
        documents.save(issue);
        if (id != null) {
            picks.deleteByMaPX(id);
            details.deleteAll(details.findById_MaPX(id));
            details.flush();
        }
        Set<String> seen = new HashSet<>();
        BigDecimal total = BigDecimal.ZERO;
        List<ChiTietPhieuXuat> requested = new ArrayList<>();
        for (ChiTietPhieuXuatRequest line : request.chiTiet()) {
            require(line != null, "Dòng xuất trống.");
            validateLine(line.maHH(), line.soLuongXuat(), line.donGiaXuat());
            require(seen.add(line.maHH()) && products.existsById(line.maHH()), "Mã hàng xuất trùng hoặc không tồn tại.");
            ChiTietPhieuXuat row = new ChiTietPhieuXuat();
            row.setId(new ChiTietPhieuXuatId(issue.getMaPX(), line.maHH()));
            row.setSoLuongXuat(line.soLuongXuat());
            row.setDonGiaXuat(line.donGiaXuat());
            requested.add(row);
            total = total.add(line.donGiaXuat().multiply(BigDecimal.valueOf(line.soLuongXuat())));
        }
        issue.setTongTien(total);
        details.saveAll(requested);
        ledger.plan(issue, requested);
        auditLogs.ghiLog(
                "PHIEU_XUAT", id == null ? "THEM_MOI" : "CAP_NHAT", "Phiếu xuất (" + issue.getMaPhieu() + ")",
                id == null ? "Tạo phiếu xuất mới." : "Cập nhật phiếu xuất.",
                oldData,
                snapshot(issue, requested)
        );
        return issue;
    }

    private void requireEditable(PhieuXuat issue, Integer staff) {
        require(staff.equals(issue.getMaNV()) && (DANG_LAY.equals(issue.getTrangThai()) || TRA.equals(issue.getTrangThai())),
                "Chỉ người lập được điều chỉnh phiếu đang lấy hàng hoặc bị trả lại.");
    }

    public PhieuXuat guiDuyet(Integer id, Integer staff) {
        PhieuXuat issue = lock(id);
        requireEditable(issue, staff);
        String oldStatus = issue.getTrangThai();
        List<DongLayHang> list = ledger.pickList(id);
        require(!list.isEmpty(), "Phiếu chưa có danh sách lấy hàng.");
        issue.setTrangThai(CHO);
        auditLogs.ghiLog(
                "PHIEU_XUAT", "DOI_TRANG_THAI", "Phiếu xuất (" + issue.getMaPhieu() + ")",
                "Gửi phiếu xuất để duyệt theo số lượng cần lấy.",
                Map.of("trangThai", oldStatus),
                Map.of("trangThai", issue.getTrangThai())
        );
        return issue;
    }

    public PhieuXuat xetDuyet(Integer id, CapNhatTrangThaiRequest decision, String reviewer) {
        PhieuXuat issue = lock(id);
        require(CHO.equals(issue.getTrangThai()), "Phiếu không ở trạng thái chờ duyệt.");
        String oldStatus = issue.getTrangThai();
        if (TRA.equals(decision.trangThai()) || DA_HUY.equals(decision.trangThai())) {
            issue.setLyDoTra(reason(decision.lyDo()));
            issue.setTrangThai(decision.trangThai());
            issue.setNguoiDuyet(reviewer);
            issue.setLucDuyet(LocalDateTime.now(MUI_GIO));
        } else {
            require(DUYET.equals(decision.trangThai()), "Quyết định duyệt không hợp lệ.");
            List<ChiTietPhieuXuat> requested = details.findById_MaPX(id);
            Map<String, Long> planned = new HashMap<>();
            for (DongLayHang pick : ledger.pickList(id)) {
                require(pick.getCanLay() != null && pick.getCanLay() > 0,
                        "Danh sách lấy hàng có số lượng không hợp lệ.");
                planned.merge(pick.getMaHH(), pick.getCanLay().longValue(), Long::sum);
            }
            require(!requested.isEmpty() && planned.size() == requested.size()
                            && requested.stream().allMatch(line ->
                                    planned.getOrDefault(line.getId().getMaHH(), 0L) == line.getSoLuongXuat().longValue()),
                    "Danh sách lấy hàng không đủ số lượng yêu cầu.");
            ledger.issue(issue);
            issue.setTrangThai(DUYET);
            issue.setNguoiDuyet(reviewer);
            issue.setLucDuyet(LocalDateTime.now(MUI_GIO));
        }
        auditLogs.ghiLog(
                "PHIEU_XUAT", "DOI_TRANG_THAI", "Phiếu xuất (" + issue.getMaPhieu() + ")",
                "Chuyển trạng thái phiếu xuất từ " + oldStatus + " sang " + issue.getTrangThai() + ".",
                Map.of("trangThai", oldStatus),
                Map.of("trangThai", issue.getTrangThai())
        );
        return issue;
    }

    private Map<String, Object> snapshot(PhieuXuat issue, List<ChiTietPhieuXuat> lines) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("maPX", issue.getMaPX());
        data.put("loai", issue.getLoai());
        data.put("ngayXuat", issue.getNgayXuat());
        data.put("tongTien", issue.getTongTien());
        data.put("trangThai", issue.getTrangThai());
        data.put("ghiChu", issue.getGhiChu());
        data.put("chiTiet", lines.stream().map(line -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("maHH", line.getId().getMaHH());
            row.put("soLuongXuat", line.getSoLuongXuat());
            row.put("donGiaXuat", line.getDonGiaXuat());
            return row;
        }).toList());
        return data;
    }
}
