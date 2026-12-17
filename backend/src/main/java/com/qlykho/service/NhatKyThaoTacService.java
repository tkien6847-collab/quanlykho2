package com.qlykho.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.qlykho.dto.NhatKyThaoTacPageResponse;
import com.qlykho.entity.NhanVien;
import com.qlykho.entity.NhatKyThaoTac;
import com.qlykho.entity.TaiKhoan;
import com.qlykho.entity.VaiTro;
import com.qlykho.repository.NhanVienRepository;
import com.qlykho.repository.NhatKyThaoTacRepository;
import com.qlykho.repository.TaiKhoanRepository;
import com.qlykho.repository.VaiTroRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Service
public class NhatKyThaoTacService {
    private final NhatKyThaoTacRepository logs;
    private final TaiKhoanRepository accounts;
    private final NhanVienRepository employees;
    private final VaiTroRepository roles;
    private final ObjectMapper objectMapper;

    public NhatKyThaoTacService(
            NhatKyThaoTacRepository logs,
            TaiKhoanRepository accounts,
            NhanVienRepository employees,
            VaiTroRepository roles,
            ObjectMapper objectMapper
    ) {
        this.logs = logs;
        this.accounts = accounts;
        this.employees = employees;
        this.roles = roles;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public void ghiLog(
            String phanHe,
            String hanhDong,
            String banGhiTacDong,
            String chiTiet,
            Object duLieuCu,
            Object duLieuMoi
    ) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication == null || !authentication.isAuthenticated()
                ? null : authentication.getName();
        TaiKhoan actor = username == null || "anonymousUser".equals(username)
                ? null : accounts.findByTenDangNhap(username).orElse(null);

        String actorName = username == null || "anonymousUser".equals(username) ? "Hệ thống" : username;
        String actorRole = "";
        Long actorId = null;
        if (actor != null) {
            actorId = actor.getMaTK().longValue();
            NhanVien employee = employees.findById(actor.getMaNV()).orElse(null);
            if (employee != null) {
                String fullName = ThongTinNhanVienText.hoTenHienThi(employee.getHoTen(), username);
                if (!fullName.isBlank()) actorName = fullName;
            }
            VaiTro role = roles.findById(actor.getMaVaiTro()).orElse(null);
            if (role != null) actorRole = role.getTenVaiTro();
        }

        NhatKyThaoTac log = new NhatKyThaoTac();
        log.setNguoiThucHien(actorRole.isBlank() ? actorName : actorName + " (" + actorRole + ")");
        log.setTaiKhoanId(actorId);
        log.setPhanHe(phanHe);
        log.setHanhDong(hanhDong);
        log.setBanGhiTacDong(banGhiTacDong);
        log.setChiTiet(chiTiet);
        log.setDuLieuCu(toJson(duLieuCu));
        log.setDuLieuMoi(toJson(duLieuMoi));
        log.setThoiGian(LocalDateTime.now());
        logs.save(log);
    }

    @Transactional(readOnly = true)
    public NhatKyThaoTacPageResponse timKiem(
            int page,
            int size,
            String keyword,
            String phanHe,
            String hanhDong,
            String trangThai,
            String vaiTro,
            LocalDate tuNgay,
            LocalDate denNgay
    ) {
        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException("Phân trang không hợp lệ.");
        }
        if (tuNgay != null && denNgay != null && tuNgay.isAfter(denNgay)) {
            throw new IllegalArgumentException("Ngày bắt đầu không được sau ngày kết thúc.");
        }
        String normalizedKeyword = blankToNull(keyword);
        if (normalizedKeyword != null) {
            normalizedKeyword = normalizedKeyword.replace("!", "!!").replace("%", "!%").replace("_", "!_");
        }
        String normalizedModule = blankToNull(phanHe);
        String normalizedAction = blankToNull(hanhDong);
        String normalizedStatus = blankToNull(trangThai);
        String normalizedRole = blankToNull(vaiTro);
        if (normalizedStatus != null && !java.util.List.of("Hoạt động", "Ngừng hoạt động").contains(normalizedStatus)) {
            throw new IllegalArgumentException("Trạng thái lọc không hợp lệ.");
        }
        if (normalizedRole != null && !java.util.List.of("ADMIN", "MANAGER", "EMPLOYEE").contains(normalizedRole)) {
            throw new IllegalArgumentException("Vai trò lọc không hợp lệ.");
        }
        LocalDateTime start = tuNgay == null ? null : tuNgay.atStartOfDay();
        LocalDateTime endExclusive = denNgay == null ? null : denNgay.plusDays(1).atStartOfDay();
        Page<NhatKyThaoTac> result = logs.search(
                normalizedKeyword,
                normalizedModule,
                normalizedAction,
                normalizedStatus,
                normalizedRole,
                start,
                endExclusive,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "thoiGian", "id"))
        );
        return new NhatKyThaoTacPageResponse(
                result.getContent(),
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages()
        );
    }

    private String toJson(Object value) {
        if (value == null) return null;
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Không thể tuần tự hóa dữ liệu nhật ký thao tác.", exception);
        }
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
