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
public class PhieuNhapService {
    private final PhieuNhapRepository documents;
    private final DongNhapKhoRepository details;
    private final PhanBoViTriNhapRepository locationAllocations;
    private final ViTriKhoRepository locations;
    private final KeLuuTruRepository racks;
    private final HangHoaRepository products;
    private final DanhMucRepository categories;
    private final QuyTrinhKho rules;
    private final SoKho ledger;
    private final NhatKyThaoTacService auditLogs;
    private final MaPhieuService maPhieuService;
    private final NhanVienRepository staffRepository;

    public PhieuNhapService(PhieuNhapRepository documents, DongNhapKhoRepository details,
            PhanBoViTriNhapRepository locationAllocations, ViTriKhoRepository locations,
            KeLuuTruRepository racks, HangHoaRepository products, DanhMucRepository categories, QuyTrinhKho rules,
            SoKho ledger, NhatKyThaoTacService auditLogs, MaPhieuService maPhieuService,
            NhanVienRepository staffRepository) {
        this.documents = documents;
        this.details = details;
        this.locationAllocations = locationAllocations;
        this.locations = locations;
        this.racks = racks;
        this.products = products;
        this.categories = categories;
        this.rules = rules;
        this.ledger = ledger;
        this.auditLogs = auditLogs;
        this.maPhieuService = maPhieuService;
        this.staffRepository = staffRepository;
    }

    public List<PhieuNhap> layDanhSachPhieuNhap() {
        List<PhieuNhap> list = documents.findAll();
        Map<Integer, NhanVien> names = new HashMap<>();
        staffRepository.findAllById(list.stream().map(PhieuNhap::getMaNV).filter(Objects::nonNull).distinct().toList())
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

    private PhieuNhap lock(Integer id) {
        return documents.lockById(id).orElseThrow(() -> new NoSuchElementException("Không tìm thấy phiếu."));
    }

    public PhieuNhap luu(Integer id, TaoPhieuNhapRequest request, Integer staff) {
        PhieuNhap receipt = id == null ? new PhieuNhap() : lock(id);
        Map<String, Object> oldData = null;
        if (id != null) {
            require(TAM.equals(receipt.getTrangThai()) || TRA.equals(receipt.getTrangThai()), "Phiếu nhập đã gửi duyệt.");
            require(staff.equals(receipt.getMaNV()), "Chỉ người lập phiếu được sửa phiếu này.");
            List<DongNhapKho> oldLines = details.findByMaPNOrderByMaDong(id);
            oldLines.forEach(line -> line.setPhanBoViTri(
                    locationAllocations.findByMaDongOrderById(line.getMaDong())));
            oldData = snapshot(receipt, oldLines);
        }
        String kind = request.loai() == null ? NCC : request.loai();
        rules.validateHeader(true, kind, request.maNCC(), request.maKH(), request.khoDoiUng(), request.ngayNhap(), request.ghiChu());
        require(request.chiTiet() != null && !request.chiTiet().isEmpty(), "Cần ít nhất một dòng thực nhận.");
        receipt.setMaNV(staff);
        staffRepository.findById(staff).ifPresent(person -> {
            receipt.setTenNguoiLap(person.getHoTen());
            receipt.setSoNguoiLap(person.getMaNV());
        });
        receipt.setNgayNhap(request.ngayNhap());
        if (id == null) receipt.setMaPhieu(maPhieuService.next("PN", request.ngayNhap()));
        receipt.setLoai(kind);
        receipt.setMaNCC(NCC.equals(kind) ? request.maNCC() : null);
        receipt.setMaKH(KH_TRA.equals(kind) ? request.maKH() : null);
        receipt.setKhoDoiUng(CHUYEN.equals(kind) ? request.khoDoiUng().strip() : null);
        receipt.setGhiChu(request.ghiChu());
        receipt.setTrangThai(TAM);
        documents.save(receipt);
        if (id != null) {
            List<Long> oldLineIds = details.findByMaPNOrderByMaDong(id).stream()
                    .map(DongNhapKho::getMaDong).toList();
            if (!oldLineIds.isEmpty()) locationAllocations.deleteByMaDongIn(oldLineIds);
            details.deleteByMaPN(id);
        }
        BigDecimal total = BigDecimal.ZERO;
        for (ChiTietPhieuNhapRequest line : request.chiTiet()) {
            require(line != null, "Dòng nhập trống.");
            String productCode = line.maHH() == null ? "" : line.maHH().strip();
            validateLine(productCode, line.soLuongNhap(), line.donGiaNhap());
            requireText(productCode, 128, "Mã hàng hóa không được để trống và tối đa 128 ký tự.");
            HangHoa product = products.findById(productCode).orElseGet(() -> createProduct(line, productCode));
            require(!"Ngừng hoạt động".equals(product.getTrangThai()),
                    "Hàng hóa " + productCode + " đã ngừng hoạt động. Hãy kích hoạt lại trước khi chọn vị trí nhập.");
            DanhMuc category = categories.findById(product.getMaDM())
                    .orElseThrow(() -> new IllegalArgumentException("Danh mục của hàng hóa không tồn tại."));
            require(DanhMuc.HOAT_DONG.equals(category.getTrangThai()),
                    "Danh mục " + category.getTenDM() + " đã ngừng hoạt động, không thể nhập hàng.");
            requireText(line.maLo(), 60, "Cần nhập mã lô (tối đa 60 ký tự).");
            require(line.tinhTrang() != null && Set.of(DAT, LOI, HONG).contains(line.tinhTrang()), "Cần chọn tình trạng hàng.");
            require(line.ngaySanXuat() == null || !line.ngaySanXuat().isAfter(receipt.getNgayNhap()),
                    "Ngày sản xuất không được sau ngày nhập kho.");
            require(line.ngaySanXuat() == null || line.hanSuDung() == null || !line.ngaySanXuat().isAfter(line.hanSuDung()),
                    "Ngày sản xuất không được sau hạn sử dụng.");
            validateLocationAllocations(line, product);
            DongNhapKho row = new DongNhapKho();
            row.setMaPN(receipt.getMaPN());
            row.setMaHH(productCode);
            row.setMaLo(line.maLo().strip());
            row.setSoLuongNhap(line.soLuongNhap());
            row.setDonGiaNhap(line.donGiaNhap());
            row.setTinhTrang(line.tinhTrang());
            row.setNgaySanXuat(line.ngaySanXuat());
            row.setHanSuDung(line.hanSuDung());
            details.save(row);
            if (line.phanBoViTri() != null) {
                for (PhanBoViTriNhapRequest allocation : line.phanBoViTri()) {
                    if (allocation == null) continue;
                    PhanBoViTriNhap savedAllocation = new PhanBoViTriNhap();
                    savedAllocation.setMaDong(row.getMaDong());
                    savedAllocation.setMaViTriCode(allocation.maViTriCode().trim());
                    savedAllocation.setSoLuong(allocation.soLuong());
                    locationAllocations.save(savedAllocation);
                }
            }
            total = total.add(line.donGiaNhap().multiply(BigDecimal.valueOf(line.soLuongNhap())));
        }
        receipt.setTongTien(total);
        List<DongNhapKho> savedLines = details.findByMaPNOrderByMaDong(receipt.getMaPN());
        savedLines.forEach(line -> line.setPhanBoViTri(
                locationAllocations.findByMaDongOrderById(line.getMaDong())));
        auditLogs.ghiLog(
                "PHIEU_NHAP", id == null ? "THEM_MOI" : "CAP_NHAT", "Phiếu nhập (" + receipt.getMaPhieu() + ")",
                id == null ? "Tạo phiếu nhập tạm." : "Cập nhật phiếu nhập tạm.",
                oldData,
                snapshot(receipt, savedLines)
        );
        return receipt;
    }

    private HangHoa createProduct(ChiTietPhieuNhapRequest line, String productCode) {
        requireText(line.tenHH(), 100, "Cần nhập tên hàng hóa mới (tối đa 100 ký tự).");
        if (products.existsByNormalizedNameExceptId(line.tenHH().strip(), null)) {
            throw new IllegalArgumentException("Tên hàng hóa đã tồn tại. Vui lòng chọn hàng hóa hiện có hoặc nhập tên khác.");
        }
        requireText(line.donViTinh(), 20, "Cần nhập đơn vị tính hàng hóa mới (tối đa 20 ký tự).");
        require(line.maDM() != null, "Cần chọn danh mục cho hàng hóa mới.");
        DanhMuc category = categories.findById(line.maDM())
                .orElseThrow(() -> new IllegalArgumentException("Danh mục không tồn tại."));
        require(DanhMuc.HOAT_DONG.equals(category.getTrangThai()), "Danh mục đã ngừng hoạt động.");

        HangHoa product = new HangHoa();
        product.setMaHH(productCode);
        product.setTenHH(line.tenHH().strip());
        product.setDonViTinh(line.donViTinh().strip());
        product.setDonGia(line.donGiaNhap());
        product.setSoLuongTon(0);
        product.setTrangThai("Hoạt động");
        product.setMaDM(category.getMaDM());
        HangHoa saved = products.save(product);
        auditLogs.ghiLog(
                "HANG_HOA", "THEM_MOI", saved.getTenHH() + " (#" + saved.getMaHH() + ")",
                "Tạo mặt hàng mới khi lập phiếu nhập.",
                null,
                Map.of("maHH", saved.getMaHH(), "tenHH", saved.getTenHH(),
                        "donViTinh", saved.getDonViTinh(), "maDM", saved.getMaDM())
        );
        return saved;
    }

    private void validateLocationAllocations(ChiTietPhieuNhapRequest line, HangHoa product) {
        List<PhanBoViTriNhapRequest> allocations = line.phanBoViTri();
        if (allocations == null || allocations.isEmpty()) return;
        Set<String> selectedCodes = new HashSet<>();
        long allocatedQuantity = 0;
        for (PhanBoViTriNhapRequest allocation : allocations) {
            require(allocation != null && allocation.soLuong() != null && allocation.soLuong() > 0,
                    "Mỗi vị trí nhập phải có số lượng nguyên dương.");
            String code = allocation.maViTriCode() == null ? "" : allocation.maViTriCode().trim();
            requireText(code, 50, "Mã vị trí nhập không hợp lệ.");
            require(selectedCodes.add(code.toUpperCase(Locale.ROOT)), "Không chọn trùng vị trí nhập.");
            ViTriKho slot = locations.findByMaViTriCodeIgnoreCase(code)
                    .orElseThrow(() -> new IllegalArgumentException("Vị trí nhập không tồn tại: " + code));
            requireCategoryAllowed(slot, product.getMaDM());
            allocatedQuantity += allocation.soLuong();
        }
        require(allocatedQuantity <= line.soLuongNhap(),
                "Tổng số lượng phân bổ vị trí không được vượt số lượng nhập của mặt hàng.");
    }

    private void requireCategoryAllowed(ViTriKho slot, Integer categoryId) {
        Set<Integer> allowed = racks.findById(slot.getMaKe())
                .map(KeLuuTru::getDanhMucChoPhep).orElse(Set.of());
        require(allowed.isEmpty() || allowed.contains(categoryId),
                "Kệ " + slot.getMaKe() + " không nhận danh mục của mặt hàng.");
    }

    public PhieuNhap taoVaGuiDuyet(TaoPhieuNhapRequest request, Integer staff) {
        PhieuNhap receipt = luu(null, request, staff);
        return guiDuyet(receipt.getMaPN(), staff);
    }

    public PhieuNhap guiDuyet(Integer id, Integer staff) {
        PhieuNhap receipt = lock(id);
        require(staff.equals(receipt.getMaNV()) && TAM.equals(receipt.getTrangThai()), "Chỉ người lập được gửi phiếu tạm để duyệt.");
        String oldStatus = receipt.getTrangThai();
        receipt.setTrangThai(CHO);
        auditLogs.ghiLog(
                "PHIEU_NHAP", "DOI_TRANG_THAI", "Phiếu nhập (" + receipt.getMaPhieu() + ")",
                "Gửi phiếu nhập để duyệt.",
                Map.of("trangThai", oldStatus),
                Map.of("trangThai", receipt.getTrangThai())
        );
        return receipt;
    }

    public PhieuNhap xetDuyet(Integer id, CapNhatTrangThaiRequest decision, String reviewer) {
        PhieuNhap receipt = lock(id);
        require(CHO.equals(receipt.getTrangThai()), "Phiếu không ở trạng thái chờ duyệt.");
        String oldStatus = receipt.getTrangThai();
        if (TRA.equals(decision.trangThai()) || DA_HUY.equals(decision.trangThai())) {
            receipt.setLyDoTra(reason(decision.lyDo()));
            receipt.setTrangThai(decision.trangThai());
            receipt.setNguoiDuyet(reviewer);
            receipt.setLucDuyet(LocalDateTime.now(MUI_GIO));
        } else {
            require(DUYET.equals(decision.trangThai()), "Quyết định duyệt không hợp lệ.");
            ledger.receive(receipt, details.findByMaPNOrderByMaDong(id));
            receipt.setTrangThai(DUYET);
            receipt.setNguoiDuyet(reviewer);
            receipt.setLucDuyet(LocalDateTime.now(MUI_GIO));
        }
        auditLogs.ghiLog(
                "PHIEU_NHAP", "DOI_TRANG_THAI", "Phiếu nhập (" + receipt.getMaPhieu() + ")",
                "Chuyển trạng thái phiếu nhập từ " + oldStatus + " sang " + receipt.getTrangThai() + ".",
                Map.of("trangThai", oldStatus),
                Map.of("trangThai", receipt.getTrangThai())
        );
        return receipt;
    }

    private Map<String, Object> snapshot(PhieuNhap receipt, List<DongNhapKho> lines) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("maPN", receipt.getMaPN());
        data.put("loai", receipt.getLoai());
        data.put("ngayNhap", receipt.getNgayNhap());
        data.put("tongTien", receipt.getTongTien());
        data.put("trangThai", receipt.getTrangThai());
        data.put("ghiChu", receipt.getGhiChu());
        data.put("chiTiet", lines.stream().map(line -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("maHH", line.getMaHH());
            row.put("maLo", line.getMaLo());
            row.put("soLuongNhap", line.getSoLuongNhap());
            row.put("donGiaNhap", line.getDonGiaNhap());
            row.put("tinhTrang", line.getTinhTrang());
            row.put("phanBoViTri", line.getPhanBoViTri().stream().map(allocation -> Map.of(
                    "maViTriCode", allocation.getMaViTriCode(),
                    "soLuong", allocation.getSoLuong()
            )).toList());
            return row;
        }).toList());
        return data;
    }
}
