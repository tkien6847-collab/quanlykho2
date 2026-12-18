package com.qlykho.service;

/**
 * Xử lý nghiệp vụ hàng hóa: tra cứu, thêm, sửa, đổi trạng thái và xóa.
 * Khi nhập Excel, dùng ExcelHangHoa để đọc từng dòng rồi áp dụng cùng quy tắc thêm
 * hàng hóa, kiểm tra trùng mã/tên và ghi nhật ký; đồng thời cung cấp file mẫu Excel.
 */

import com.qlykho.entity.DanhMuc;
import com.qlykho.entity.HangHoa;
import com.qlykho.entity.NhaCungCap;
import com.qlykho.dto.NhaCungCapHangHoaResponse;
import com.qlykho.entity.KeLuuTru;
import com.qlykho.entity.ViTriKho;
import com.qlykho.repository.DanhMucRepository;
import com.qlykho.repository.HangHoaRepository;
import com.qlykho.repository.NhaCungCapRepository;
import com.qlykho.repository.MaHangNhaCungCapRepository;
import com.qlykho.repository.KeLuuTruRepository;
import com.qlykho.repository.ViTriKhoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.qlykho.repository.DongNhapKhoRepository;
import com.qlykho.repository.TonLoRepository;
import com.qlykho.repository.ChiTietPhieuXuatRepository;
import java.util.List;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Objects;
import java.util.Set;

@Service
public class HangHoaService {
    @jakarta.persistence.PersistenceContext
    private jakarta.persistence.EntityManager entityManager;

    private final HangHoaRepository hangHoaRepository;
    private final NhaCungCapRepository nhaCungCapRepository;
    private final DanhMucRepository danhMucRepository;

    private final TonLoRepository lots;
    private final DongNhapKhoRepository receipts;
    private final ChiTietPhieuXuatRepository issues;
    private final AnhHangHoaService images;
    private final ViTriKhoRepository slots;
    private final KeLuuTruRepository racks;
    private final NhatKyThaoTacService auditLogs;
    private final ExcelHangHoa excelHangHoa;
    private final MaHangNhaCungCapRepository supplierSkus;

    public HangHoaService(HangHoaRepository hangHoaRepository, DanhMucRepository danhMucRepository,
                          NhaCungCapRepository nhaCungCapRepository,
                          TonLoRepository lots, DongNhapKhoRepository receipts, ChiTietPhieuXuatRepository issues,
                          AnhHangHoaService images, ViTriKhoRepository slots, KeLuuTruRepository racks,
                          NhatKyThaoTacService auditLogs, ExcelHangHoa excelHangHoa,
                          MaHangNhaCungCapRepository supplierSkus) {
        this.slots = slots;
        this.racks = racks;
        this.images = images;
        this.auditLogs = auditLogs;
        this.excelHangHoa = excelHangHoa;
        this.supplierSkus = supplierSkus;
        this.lots = lots;
        this.receipts = receipts;
        this.issues = issues;
        this.hangHoaRepository = hangHoaRepository;
        this.nhaCungCapRepository = nhaCungCapRepository;
        this.danhMucRepository = danhMucRepository;
    }

    @Transactional(readOnly = true)
    public List<HangHoa> layDanhSachHangHoa() {
        return hangHoaRepository.findAll().stream()
                .map(this::includeCategoryName)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<NhaCungCapHangHoaResponse> nhaCungCapDangHoatDong(String maHH) {
        return nhaCungCapRepository.findActiveByProduct(maHH, NhaCungCap.HOAT_DONG).stream()
                .map(supplier -> new NhaCungCapHangHoaResponse(
                        supplier.getMaNCC(), supplier.getMaNccCode(), supplier.getTenNCC()))
                .toList();
    }

    public List<HangHoa> timHangHoaTheoDanhMuc(Integer maDM) {
        if (maDM == null || !danhMucRepository.existsById(maDM)) {
            throw new NoSuchElementException("Không tìm thấy danh mục.");
        }
        return hangHoaRepository.findByMaDM(maDM).stream()
                .map(this::includeCategoryName)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<HangHoa> traCuuTonKho(String tenDanhMuc, String trangThai) {
        if (isBlank(tenDanhMuc)) {
            throw new IllegalArgumentException("Tên danh mục là bắt buộc.");
        }
        if (tenDanhMuc.trim().length() > 100) {
            throw new IllegalArgumentException("Tên danh mục không được vượt quá 100 ký tự.");
        }
        if (isBlank(trangThai) || !List.of("Còn hàng", "Hết hàng", "Sắp hết").contains(trangThai)) {
            throw new IllegalArgumentException("Trạng thái tồn kho không hợp lệ.");
        }

        return danhMucRepository.findFirstByTenDMIgnoreCase(tenDanhMuc.trim())
                .map(category -> hangHoaRepository.findByMaDM(category.getMaDM()).stream()
                        .filter(product -> matchesStockStatus(product.getSoLuongTon(), trangThai))
                        .map(product -> {
                            product.setTenDM(category.getTenDM());
                            return product;
                        })
                        .toList())
                .orElseGet(List::of);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public HangHoa themHangHoa(HangHoa hangHoa, MultipartFile anh) {
        resolveCategory(hangHoa, null);
        hangHoa.setSoLuongTon(0);
        hangHoa.setTrangThai("Hoạt động");
        validate(hangHoa, null);
        requireUniqueName(hangHoa.getTenHH(), null);
        hangHoa.setMaHH(MaHangHoa.resolve(hangHoa.getMaHH(), hangHoa.getTenDM(), hangHoa.getTenHH()));
        if (hangHoaRepository.existsById(hangHoa.getMaHH())) {
            throw new IllegalArgumentException("Mã hàng hóa đã tồn tại. Vui lòng nhập mã khác.");
        }
        if (anh != null) images.upload(hangHoa, anh);
        entityManager.persist(hangHoa);
        auditLogs.ghiLog(
                "HANG_HOA", "THEM_MOI", hangHoa.getTenHH() + " (#" + hangHoa.getMaHH() + ")",
                "Thêm mặt hàng mới.",
                null,
                snapshot(hangHoa)
        );
        return hangHoa;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public int nhapTuExcel(MultipartFile file) {
        List<ExcelHangHoa.ExcelRow> rows = excelHangHoa.read(file);
        for (ExcelHangHoa.ExcelRow row : rows) {
            try {
                themHangHoa(row.product(), null);
                entityManager.flush();
            } catch (RuntimeException exception) {
                throw new IllegalArgumentException("Dòng " + row.rowNumber() + ": " + exception.getMessage(), exception);
            }
        }
        return rows.size();
    }

    public byte[] mauExcel() { return excelHangHoa.template(); }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public HangHoa capNhatHangHoa(String maHH, HangHoa thongTinMoi, MultipartFile anh, boolean giuAnhHienTai) {
        HangHoa hangHoa = hangHoaRepository.lockById(maHH)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy hàng hóa."));
        Map<String, Object> oldData = snapshot(hangHoa);
        if (thongTinMoi != null) {
            resolveCategory(thongTinMoi, hangHoa.getMaDM());
            thongTinMoi.setMaHH(maHH);
            thongTinMoi.setSoLuongTon(hangHoa.getSoLuongTon());
        }
        validate(thongTinMoi, hangHoa.getViTriKe());
        requireUniqueName(thongTinMoi.getTenHH(), maHH);
        if (anh != null) {
            images.upload(thongTinMoi, anh);
            images.deleteAfterCommit(hangHoa.getCloudinaryPublicId());
        } else if (giuAnhHienTai || Objects.equals(hangHoa.getHinhAnh(), thongTinMoi.getHinhAnh())) {
            thongTinMoi.setHinhAnh(hangHoa.getHinhAnh());
            thongTinMoi.setCloudinaryPublicId(hangHoa.getCloudinaryPublicId());
        } else {
            images.deleteAfterCommit(hangHoa.getCloudinaryPublicId());
        }
        HangHoa saved = hangHoaRepository.save(thongTinMoi);
        auditLogs.ghiLog(
                "HANG_HOA", "CAP_NHAT", saved.getTenHH() + " (#" + saved.getMaHH() + ")",
                "Cập nhật thông tin mặt hàng.",
                oldData,
                snapshot(saved)
        );
        return saved;
    }

    @Transactional
    public HangHoa capNhatTrangThai(String maHH, String trangThai) {
        if (!"Hoạt động".equals(trangThai) && !"Ngừng hoạt động".equals(trangThai)) {
            throw new IllegalArgumentException("Trạng thái hàng hóa không hợp lệ.");
        }
        HangHoa product = hangHoaRepository.lockById(maHH)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy hàng hóa."));
        if (Objects.equals(product.getTrangThai(), trangThai)) {
            return includeCategoryName(product);
        }
        Map<String, Object> oldData = snapshot(product);
        product.setTrangThai(trangThai);
        HangHoa saved = hangHoaRepository.save(product);
        auditLogs.ghiLog(
                "HANG_HOA", "CAP_NHAT_TRANG_THAI", saved.getTenHH() + " (#" + saved.getMaHH() + ")",
                "Chuyển trạng thái hàng hóa sang " + trangThai + ".",
                oldData,
                snapshot(saved)
        );
        return includeCategoryName(saved);
    }

    @Transactional
    public void xoaHangHoa(String maHH) {
        HangHoa product = hangHoaRepository.lockById(maHH)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy hàng hóa."));
        if (lots.existsByMaHH(maHH) || receipts.existsByMaHH(maHH) || issues.existsById_MaHH(maHH))
            throw new IllegalArgumentException("Hàng hóa đã có tồn hoặc được sử dụng trên phiếu kho.");
        Map<String, Object> oldData = snapshot(product);
        nhaCungCapRepository.findAll().forEach(supplier ->
                supplier.getMatHang().removeIf(item -> maHH.equals(item.getMaHH())));
        supplierSkus.deleteAll(supplierSkus.findByMaHH(maHH));
        hangHoaRepository.deleteById(maHH);
        images.deleteAfterCommit(product.getCloudinaryPublicId());
        auditLogs.ghiLog(
                "HANG_HOA", "XOA", product.getTenHH() + " (#" + product.getMaHH() + ")",
                "Xóa mặt hàng.",
                oldData,
                null
        );
    }

    private Map<String, Object> snapshot(HangHoa product) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("maHH", product.getMaHH());
        data.put("tenHH", product.getTenHH());
        data.put("tenDM", product.getMaDM() == null ? null
                : danhMucRepository.findById(product.getMaDM()).map(DanhMuc::getTenDM).orElse(null));
        data.put("donViTinh", product.getDonViTinh());
        data.put("donGia", product.getDonGia());
        data.put("soLuongTon", product.getSoLuongTon());
        data.put("viTriKe", product.getViTriKe());
        data.put("trangThai", product.getTrangThai());
        return data;
    }

    private void resolveCategory(HangHoa hangHoa, Integer currentCategoryId) {
        if (hangHoa == null) {
            return;
        }

        DanhMuc category;
        if (isBlank(hangHoa.getTenDM())) {
            if (hangHoa.getMaDM() == null) {
                return;
            }
            category = danhMucRepository.findById(hangHoa.getMaDM())
                    .orElseThrow(() -> new IllegalArgumentException("Danh mục không tồn tại."));
        } else {
            String categoryName = hangHoa.getTenDM().trim();
            if (categoryName.length() > 100) {
                throw new IllegalArgumentException("Tên danh mục không được vượt quá 100 ký tự.");
            }
            category = danhMucRepository.findFirstByTenDMIgnoreCase(categoryName)
                    .orElseThrow(() -> new IllegalArgumentException("Danh mục không tồn tại. Vui lòng chọn danh mục đã được tạo."));
        }

        if (!DanhMuc.HOAT_DONG.equals(category.getTrangThai()) && !Objects.equals(category.getMaDM(), currentCategoryId)) {
            throw new IllegalArgumentException("Danh mục đã ngừng hoạt động. Vui lòng chọn danh mục đang hoạt động.");
        }
        hangHoa.setMaDM(category.getMaDM());
        hangHoa.setTenDM(category.getTenDM());
    }

    private void requireUniqueName(String name, String excludedId) {
        if (hangHoaRepository.existsByNormalizedNameExceptId(name.strip(), excludedId)) {
            throw new IllegalArgumentException("Tên hàng hóa đã tồn tại. Vui lòng nhập tên khác.");
        }
    }

    private void validate(HangHoa hangHoa, String currentLocation) {
        if (hangHoa == null
                || isBlank(hangHoa.getTenHH())
                || isBlank(hangHoa.getDonViTinh())
                || isBlank(hangHoa.getTrangThai())
                || hangHoa.getDonGia() == null
                || hangHoa.getDonGia().signum() < 0
                || hangHoa.getSoLuongTon() == null
                || hangHoa.getSoLuongTon() < 0
                || hangHoa.getMaDM() == null) {
            throw new IllegalArgumentException("Thông tin hàng hóa không hợp lệ.");
        }
        String location = hangHoa.getViTriKe();
        if (isBlank(location)) return;
        if (currentLocation != null && currentLocation.trim().equalsIgnoreCase(location.trim())) {
            hangHoa.setViTriKe(currentLocation);
            return;
        }
        ViTriKho destination = slots.findLockedByMaViTriCodeIgnoreCase(location.trim())
                .orElseThrow(() -> new IllegalArgumentException("Vị trí kệ không tồn tại."));
        String slot = destination.getMaViTriCode();
        Set<Integer> allowedCategories = racks.findById(destination.getMaKe())
                .map(KeLuuTru::getDanhMucChoPhep).orElse(Set.of());
        if (!allowedCategories.isEmpty() && !allowedCategories.contains(hangHoa.getMaDM())) {
            throw new IllegalArgumentException("Kệ " + destination.getMaKe() + " không nhận danh mục của mặt hàng.");
        }
        if (hangHoaRepository.existsByViTriKeIgnoreCase(slot) || lots.occupiedByOtherProduct(slot, hangHoa.getMaHH())) {
            throw new IllegalArgumentException("Vị trí kệ đã có sản phẩm.");
        }
        hangHoa.setViTriKe(slot);
    }

    private HangHoa includeCategoryName(HangHoa hangHoa) {
        danhMucRepository.findById(hangHoa.getMaDM())
                .ifPresent(category -> hangHoa.setTenDM(category.getTenDM()));
        return hangHoa;
    }

    private boolean matchesStockStatus(Integer quantity, String status) {
        return switch (status) {
            case "Còn hàng" -> quantity > 5;
            case "Sắp hết" -> quantity > 0 && quantity <= 5;
            case "Hết hàng" -> quantity == 0;
            default -> false;
        };
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

}
