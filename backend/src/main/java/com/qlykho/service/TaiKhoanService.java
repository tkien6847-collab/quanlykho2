package com.qlykho.service;

/**
 * Xử lý nghiệp vụ tài khoản, vai trò, mật khẩu và thông báo email.
 * Khi nhập Excel, dùng ExcelTaiKhoan để đọc dữ liệu, kiểm tra từng dòng và trùng lặp
 * trong file/cơ sở dữ liệu, sau đó tạo tài khoản theo vai trò trong một giao dịch.
 */

import com.qlykho.dto.TaiKhoanResponse;
import com.qlykho.dto.QuenMatKhauRequest;
import com.qlykho.dto.TaoTaiKhoanQuanLyRequest;
import com.qlykho.dto.TaoTaiKhoanNhanVienRequest;
import com.qlykho.dto.TaoTaiKhoanTheoVaiTroRequest;
import com.qlykho.dto.TaoTaiKhoanRequest;
import com.qlykho.entity.NhanVien;
import com.qlykho.entity.TaiKhoan;
import com.qlykho.entity.VaiTro;
import com.qlykho.repository.NhanVienRepository;
import com.qlykho.repository.TaiKhoanRepository;
import com.qlykho.repository.VaiTroRepository;
import com.qlykho.security.AccountRole;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.http.HttpStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.util.List;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import org.springframework.web.multipart.MultipartFile;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.regex.Pattern;

@Service
public class TaiKhoanService {
    private static final Logger logger = LoggerFactory.getLogger(TaiKhoanService.class);
    private static final String PASSWORD_CHARACTERS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
    private static final String LOGIN_URL = "https://quanlykho2-1.onrender.com/";
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern PHONE = Pattern.compile("^\\+?[0-9]{9,15}$");
    private final TaiKhoanRepository taiKhoanRepository;
    private final NhanVienRepository nhanVienRepository;
    private final VaiTroRepository vaiTroRepository;
    private final BCryptPasswordEncoder passwordEncoder;
    private final JavaMailSender mailSender;
    private final String mailFrom;
    private final NhatKyThaoTacService auditLogs;
    private final ExcelTaiKhoan excelTaiKhoan;

    public TaiKhoanService(
            TaiKhoanRepository taiKhoanRepository,
            NhanVienRepository nhanVienRepository,
            VaiTroRepository vaiTroRepository,
            BCryptPasswordEncoder passwordEncoder,
            JavaMailSender mailSender,
            NhatKyThaoTacService auditLogs,
            ExcelTaiKhoan excelTaiKhoan,
            @Value("${spring.mail.username}") String mailFrom
    ) {
        this.taiKhoanRepository = taiKhoanRepository;
        this.nhanVienRepository = nhanVienRepository;
        this.vaiTroRepository = vaiTroRepository;
        this.passwordEncoder = passwordEncoder;
        this.mailSender = mailSender;
        this.auditLogs = auditLogs;
        this.excelTaiKhoan = excelTaiKhoan;
        this.mailFrom = mailFrom;
    }

    public List<TaiKhoanResponse> layDanhSachTaiKhoan() {
        return taiKhoanRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional
    public int nhapTuExcel(MultipartFile file) {
        List<TaoTaiKhoanTheoVaiTroRequest> rows = excelTaiKhoan.read(file);
        Set<String> usernames = new HashSet<>();
        Set<String> emails = new HashSet<>();
        Set<String> phones = new HashSet<>();
        for (int index = 0; index < rows.size(); index++) {
            TaoTaiKhoanTheoVaiTroRequest row = rows.get(index);
            try {
                validateNewAccount(row.hoTen(), row.tenDangNhap(), row.email(), row.soDienThoai());
                if (!List.of("Nhân viên", "Quản lý").contains(row.vaiTro())) {
                    throw new IllegalArgumentException("Vai trò phải là Nhân viên hoặc Quản lý.");
                }
                String username = row.tenDangNhap().strip().toLowerCase(Locale.ROOT);
                String email = row.email().strip().toLowerCase(Locale.ROOT);
                String phone = normalizePhone(row.soDienThoai());
                if (!usernames.add(username) || taiKhoanRepository.existsByTenDangNhap(row.tenDangNhap().strip())) {
                    throw new IllegalArgumentException("Tên đăng nhập bị trùng.");
                }
                if (!emails.add(email) || nhanVienRepository.existsByEmail(row.email().strip())) {
                    throw new IllegalArgumentException("Email bị trùng.");
                }
                if (!phones.add(phone) || nhanVienRepository.existsBySoDienThoai(phone)) {
                    throw new IllegalArgumentException("Số điện thoại bị trùng.");
                }
            } catch (IllegalArgumentException exception) {
                throw new IllegalArgumentException("Dòng " + (index + 2) + ": " + exception.getMessage(), exception);
            }
        }
        for (TaoTaiKhoanTheoVaiTroRequest row : rows) taoTaiKhoanTheoVaiTro(row);
        return rows.size();
    }

    @Transactional
    public TaiKhoanResponse taoTaiKhoanTheoVaiTro(TaoTaiKhoanTheoVaiTroRequest request) {
        validateNewAccount(request == null ? null : request.hoTen(), request == null ? null : request.tenDangNhap(),
                request == null ? null : request.email(), request == null ? null : request.soDienThoai());
        String roleName = switch (request.vaiTro() == null ? "" : request.vaiTro()) {
            case "Nhân viên" -> "Nhân viên";
            case "Quản lý" -> "Quản lý";
            default -> throw new IllegalArgumentException("Vui lòng chọn vai trò Nhân viên hoặc Quản lý.");
        };
        return createAccount(request.tenDangNhap(), request.hoTen(), request.email(), request.soDienThoai(), roleName, null);
    }

    @Transactional
    public TaiKhoanResponse taoTaiKhoanQuanLy(TaoTaiKhoanQuanLyRequest request) {
        validateNewAccount(request == null ? null : request.hoTen(), request == null ? null : request.tenDangNhap(),
                request == null ? null : request.email(), request == null ? null : request.soDienThoai());
        return createAccount(request.tenDangNhap(), request.hoTen(), request.email(), request.soDienThoai(), "Quản lý", null);
    }

    @Transactional
    public TaiKhoanResponse taoTaiKhoanNhanVien(TaoTaiKhoanNhanVienRequest request) {
        validateNewAccount(request == null ? null : request.hoTen(), request == null ? null : request.tenDangNhap(),
                request == null ? null : request.email(), request == null ? null : request.soDienThoai());
        return createAccount(request.tenDangNhap(), request.hoTen(), request.email(), request.soDienThoai(), "Nhân viên", request.maNV());
    }

    private TaiKhoanResponse createAccount(
            String username,
            String fullName,
            String email,
            String phone,
            String roleName,
            Integer existingEmployeeId
    ) {
        username = username.strip();
        fullName = fullName.strip();
        email = email.strip();
        phone = normalizePhone(phone);

        if (taiKhoanRepository.existsByTenDangNhap(username)) {
            throw new IllegalArgumentException("Tên đăng nhập đã tồn tại.");
        }

        VaiTro role = vaiTroRepository.findOrCreate(roleName, roleName + " hệ thống");

        Integer maNV = findOrCreateEmployeeId(existingEmployeeId, fullName.strip(), email.strip(), phone.strip(), roleName);
        String rawPassword = randomPassword();

        TaiKhoan account = new TaiKhoan();
        account.setTenDangNhap(username);
        account.setMatKhau(passwordEncoder.encode(rawPassword));
        account.setCanDoiMatKhau(true);
        account.setTrangThai(TaiKhoan.HOAT_DONG);
        account.setMaVaiTro(role.getMaVaiTro());
        account.setMaNV(maNV);
        TaiKhoan saved = taiKhoanRepository.saveAndFlush(account);
        auditLogs.ghiLog(
                "TAI_KHOAN", "THEM_MOI", "Tài khoản: " + fullName + " (#TK" + saved.getMaTK() + ")",
                "Tạo tài khoản " + roleName + " cho " + fullName + ".",
                null,
                Map.of("tenDangNhap", username, "hoTen", fullName, "email", email.strip(), "vaiTro", roleName, "trangThai", TaiKhoan.HOAT_DONG)
        );
        sendCredentials(email.strip(), username, rawPassword);
        return toResponse(saved);
    }

    private Integer findOrCreateEmployeeId(Integer existingId, String fullName, String email, String phone, String roleName) {
        if (nhanVienRepository.existsByEmail(email)) {
            if (existingId == null || nhanVienRepository.existsByEmailAndMaNVNot(email, existingId)) {
                throw new IllegalArgumentException("Email đã được sử dụng.");
            }
        }
        if (nhanVienRepository.existsBySoDienThoai(phone)) {
            if (existingId == null || nhanVienRepository.existsBySoDienThoaiAndMaNVNot(phone, existingId)) {
                throw new IllegalArgumentException("Số điện thoại đã được sử dụng.");
            }
        }
        if (existingId != null) {
            NhanVien employee = nhanVienRepository.findById(existingId)
                    .orElseThrow(() -> new NoSuchElementException("Không tìm thấy hồ sơ nhân viên."));
            if (ThongTinNhanVienText.laChucVuQuanLy(employee.getChucVu())) {
                throw new IllegalArgumentException("Chỉ có thể gắn tài khoản vào hồ sơ nhân viên.");
            }
            if (taiKhoanRepository.existsByMaNV(existingId)) {
                throw new IllegalArgumentException("Hồ sơ nhân viên này đã có tài khoản.");
            }
            employee.setHoTen(fullName);
            employee.setEmail(email);
            employee.setSoDienThoai(phone);
            nhanVienRepository.saveAndFlush(employee);
            return existingId;
        }
        NhanVien employee = new NhanVien();
        employee.setHoTen(fullName);
        employee.setEmail(email);
        employee.setSoDienThoai(phone);
        employee.setChucVu(roleName);
        return nhanVienRepository.saveAndFlush(employee).getMaNV();
    }

    private void validateNewAccount(String fullName, String username, String email, String phone) {
        if (isBlank(fullName) || isBlank(username) || isBlank(email) || isBlank(phone)) {
            throw new IllegalArgumentException("Họ tên, tên đăng nhập, email và số điện thoại là bắt buộc.");
        }
        String normalizedPhone = normalizePhone(phone);
        if (fullName.strip().length() > 50 || username.strip().length() > 50
                || email.strip().length() > 100 || normalizedPhone.length() > 20) {
            throw new IllegalArgumentException("Thông tin tài khoản vượt quá độ dài cho phép.");
        }
        if (!EMAIL.matcher(email.strip()).matches()) {
            throw new IllegalArgumentException("Email không hợp lệ.");
        }
        if (!PHONE.matcher(normalizedPhone).matches()) {
            throw new IllegalArgumentException("Số điện thoại không hợp lệ.");
        }
    }

    private String normalizePhone(String phone) {
        return isBlank(phone) ? "" : phone.strip().replaceAll("[^0-9+]", "");
    }

    private String randomPassword() {
        StringBuilder password = new StringBuilder(8);
        for (int index = 0; index < 8; index++) {
            password.append(PASSWORD_CHARACTERS.charAt(RANDOM.nextInt(PASSWORD_CHARACTERS.length())));
        }
        return password.toString();
    }

    private void sendCredentials(String email, String username, String password) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(mailFrom);
        message.setTo(email);
        message.setSubject("Thông tin đăng nhập hệ thống quản lý kho");
        message.setText("Tài khoản của bạn đã được tạo.\nTên đăng nhập: " + username
                + "\nMật khẩu: " + password
                + "\nTruy cập để sử dụng: " + LOGIN_URL);
        try {
            mailSender.send(message);
        } catch (MailException exception) {
            logger.error("Failed to send account credentials email.", exception);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Không gửi được email mật khẩu. Tài khoản chưa được tạo.", exception);
        }
    }

    @Transactional
    public void khoiPhucMatKhau(QuenMatKhauRequest request) {
        if (request == null || isBlank(request.tenDangNhap()) || isBlank(request.email())
                || request.tenDangNhap().length() > 50 || request.email().length() > 100) {
            return;
        }

        TaiKhoan account = taiKhoanRepository.findByTenDangNhapForUpdate(request.tenDangNhap().strip()).orElse(null);
        if (account == null || !account.dangHoatDong()) {
            return;
        }

        NhanVien employee = nhanVienRepository.findById(account.getMaNV()).orElse(null);
        if (employee == null || isBlank(employee.getEmail())
                || !employee.getEmail().strip().equalsIgnoreCase(request.email().strip())) {
            return;
        }

        String temporaryPassword = randomPassword();
        account.setMatKhau(passwordEncoder.encode(temporaryPassword));
        account.setCanDoiMatKhau(true);
        sendResetCredentials(employee.getEmail().strip(), account.getTenDangNhap(), temporaryPassword);
    }

    private void sendResetCredentials(String email, String username, String password) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(mailFrom);
        message.setTo(email);
        message.setSubject("Khôi phục mật khẩu hệ thống quản lý kho");
        message.setText("Yêu cầu khôi phục mật khẩu của bạn đã được xử lý.\nTên đăng nhập: " + username
                + "\nMật khẩu tạm thời: " + password
                + "\nTruy cập để sử dụng: " + LOGIN_URL
                + "\nVui lòng đăng nhập và đổi mật khẩu ngay.");
        try {
            mailSender.send(message);
        } catch (MailException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Không gửi được email khôi phục mật khẩu. Vui lòng thử lại sau.", exception);
        }
    }

    @Transactional
    public TaiKhoanResponse taoTaiKhoan(TaoTaiKhoanRequest request) {
        if (request == null || request.nhanVien() == null) {
            throw new IllegalArgumentException("Thông tin nhân viên là bắt buộc.");
        }
        if (isBlank(request.tenDangNhap()) || isBlank(request.matKhau()) || isBlank(request.trangThai())) {
            throw new IllegalArgumentException("Tên đăng nhập, mật khẩu và trạng thái là bắt buộc.");
        }
        NhanVien nhanVien = request.nhanVien();
        if (isBlank(nhanVien.getHoTen())
                || isBlank(nhanVien.getGioiTinh())
                || nhanVien.getNgaySinh() == null
                || isBlank(nhanVien.getSoDienThoai())
                || isBlank(nhanVien.getEmail())
                || isBlank(nhanVien.getDiaChi())
                || isBlank(nhanVien.getChucVu())) {
            throw new IllegalArgumentException("Thông tin nhân viên không hợp lệ.");
        }
        VaiTro selectedRole = request.maVaiTro() == null ? null : vaiTroRepository.findById(request.maVaiTro()).orElse(null);
        if (selectedRole == null || AccountRole.fromName(selectedRole.getTenVaiTro()) == AccountRole.UNKNOWN) {
            throw new IllegalArgumentException("Vai trò không tồn tại.");
        }
        if (taiKhoanRepository.existsByTenDangNhap(request.tenDangNhap())) {
            throw new IllegalArgumentException("Tên đăng nhập đã tồn tại.");
        }
        if (request.tenDangNhap().length() > 50) {
            throw new IllegalArgumentException("Tên đăng nhập không được vượt quá 50 ký tự.");
        }

        nhanVien.setMaNV(null);
        nhanVien = nhanVienRepository.save(nhanVien);
        TaiKhoan taiKhoan = new TaiKhoan();
        taiKhoan.setTenDangNhap(request.tenDangNhap());
        taiKhoan.setMatKhau(passwordEncoder.encode(request.matKhau()));
        taiKhoan.setTrangThai(request.trangThai());
        taiKhoan.setMaVaiTro(selectedRole.getMaVaiTro());
        taiKhoan.setMaNV(nhanVien.getMaNV());
        return toResponse(taiKhoanRepository.save(taiKhoan));
    }

    @Transactional
    public TaiKhoanResponse capNhatVaiTro(Integer maTK, Integer maVaiTro, String currentUsername) {
        VaiTro role = maVaiTro == null ? null : vaiTroRepository.findById(maVaiTro).orElse(null);
        if (role == null || AccountRole.fromName(role.getTenVaiTro()) == AccountRole.UNKNOWN) {
            throw new IllegalArgumentException("Vai trò không tồn tại.");
        }
        TaiKhoan taiKhoan = taiKhoanRepository.findByMaTKForUpdate(maTK)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy tài khoản."));
        if (taiKhoan.getTenDangNhap().equals(currentUsername)) {
            throw new IllegalArgumentException("Không thể tự thay đổi vai trò của bản thân.");
        }
        if (taiKhoan.isSuperAdmin()) {
            throw new IllegalArgumentException("Không thể thay đổi vai trò của super admin.");
        }
        String oldRole = vaiTroRepository.findById(taiKhoan.getMaVaiTro()).map(VaiTro::getTenVaiTro).orElse("Không xác định");
        taiKhoan.setMaVaiTro(role.getMaVaiTro());
        if (AccountRole.fromName(role.getTenVaiTro()) != AccountRole.ADMIN) taiKhoan.setSuperAdmin(false);
        TaiKhoan saved = taiKhoanRepository.save(taiKhoan);
        TaiKhoanResponse response = toResponse(saved);
        auditLogs.ghiLog(
                "TAI_KHOAN", "DOI_VAI_TRO", "Tài khoản: " + response.hoTen() + " (#TK" + maTK + ")",
                "Đổi vai trò từ " + oldRole + " sang " + role.getTenVaiTro() + ".",
                Map.of("vaiTro", oldRole),
                Map.of("vaiTro", role.getTenVaiTro())
        );
        return response;
    }

    @Transactional
    public TaiKhoanResponse capNhatTrangThai(Integer maTK, String trangThai, String currentUsername) {
        if (!TaiKhoan.trangThaiHopLe(trangThai)) {
            throw new IllegalArgumentException("Trạng thái không hợp lệ.");
        }
        TaiKhoan account = taiKhoanRepository.findByMaTKForUpdate(maTK)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy tài khoản."));
        if (account.getTenDangNhap().equals(currentUsername) && TaiKhoan.NGUNG_HOAT_DONG.equals(trangThai)) {
            throw new IllegalArgumentException("Không thể ngừng hoạt động tài khoản đang đăng nhập.");
        }
        if (TaiKhoan.NGUNG_HOAT_DONG.equals(trangThai)
                && vaiTroRepository.findById(account.getMaVaiTro())
                        .map(VaiTro::getTenVaiTro)
                        .map(AccountRole::fromName)
                        .orElse(AccountRole.UNKNOWN) == AccountRole.ADMIN) {
            throw new IllegalArgumentException("Cần đổi vai trò admin trước khi ngừng hoạt động tài khoản.");
        }
        String oldStatus = account.getTrangThai();
        account.setTrangThai(trangThai);
        TaiKhoanResponse response = toResponse(taiKhoanRepository.save(account));
        auditLogs.ghiLog(
                "TAI_KHOAN", "DOI_TRANG_THAI", "Tài khoản: " + response.hoTen() + " (#TK" + maTK + ")",
                "Đổi trạng thái từ " + oldStatus + " sang " + trangThai + ".",
                Map.of("trangThai", oldStatus),
                Map.of("trangThai", trangThai)
        );
        return response;
    }

    @Transactional
    public void xoaTaiKhoan(Integer maTK) {
        TaiKhoan account = taiKhoanRepository.findById(maTK)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy tài khoản."));
        TaiKhoanResponse response = toResponse(account);
        String roleName = response.tenVaiTro();
        taiKhoanRepository.delete(account);
        auditLogs.ghiLog(
                "TAI_KHOAN", "XOA", "Tài khoản: " + response.hoTen() + " (#TK" + maTK + ")",
                "Xóa tài khoản " + response.tenDangNhap() + ".",
                Map.of("tenDangNhap", response.tenDangNhap(), "hoTen", response.hoTen(), "vaiTro", roleName, "trangThai", response.trangThai()),
                null
        );
    }

    private TaiKhoanResponse toResponse(TaiKhoan taiKhoan) {
        NhanVien employee = nhanVienRepository.findById(taiKhoan.getMaNV()).orElse(null);
        String roleName = vaiTroRepository.findById(taiKhoan.getMaVaiTro()).map(VaiTro::getTenVaiTro).orElse("");
        return new TaiKhoanResponse(
                taiKhoan.getMaTK(),
                taiKhoan.getTenDangNhap(),
                taiKhoan.getTrangThai(),
                taiKhoan.getMaVaiTro(),
                taiKhoan.getMaNV(),
                employee == null ? "" : ThongTinNhanVienText.hoTenHienThi(employee.getHoTen(), taiKhoan.getTenDangNhap()),
                roleName,
                taiKhoan.isSuperAdmin(),
                employee == null ? null : employee.getEmail(),
                employee == null ? null : employee.getSoDienThoai()
        );
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

}
