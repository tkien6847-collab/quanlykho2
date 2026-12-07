package com.qlykho.controller;

import com.qlykho.dto.DangNhapRequest;
import com.qlykho.dto.DangNhapResponse;
import com.qlykho.dto.DoiMatKhauRequest;
import com.qlykho.dto.QuenMatKhauRequest;
import com.qlykho.dto.TaiKhoanIdentityResponse;
import com.qlykho.dto.ThongTinCaNhan;
import com.qlykho.service.DangNhapService;
import com.qlykho.service.NhanVienService;
import com.qlykho.service.TaiKhoanService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class DangNhapController {
    private final DangNhapService dangNhapService;
    private final NhanVienService nhanVienService;
    private final TaiKhoanService taiKhoanService;

    public DangNhapController(
            DangNhapService dangNhapService,
            NhanVienService nhanVienService,
            TaiKhoanService taiKhoanService
    ) {
        this.dangNhapService = dangNhapService;
        this.nhanVienService = nhanVienService;
        this.taiKhoanService = taiKhoanService;
    }

    @PostMapping("/login")
    public DangNhapResponse dangNhap(@RequestBody DangNhapRequest request) {
        return dangNhapService.dangNhap(request);
    }

    @PostMapping("/forgot-password")
    public Map<String, String> quenMatKhau(@RequestBody QuenMatKhauRequest request) {
        taiKhoanService.khoiPhucMatKhau(request);
        return Map.of("message", "Nếu thông tin khớp với tài khoản, mật khẩu tạm sẽ được gửi đến email đã đăng ký.");
    }

    @GetMapping("/me")
    public TaiKhoanIdentityResponse danhTinh(Authentication authentication) {
        return dangNhapService.layDanhTinh(authentication.getName());
    }

    @PutMapping("/me/password")
    public TaiKhoanIdentityResponse doiMatKhau(Authentication authentication, @RequestBody DoiMatKhauRequest request) {
        return dangNhapService.doiMatKhau(authentication.getName(), request);
    }

    @GetMapping("/me/profile")
    public ThongTinCaNhan thongTinCaNhan(Authentication authentication) {
        return nhanVienService.layThongTinCaNhan(authentication.getName());
    }

    @PutMapping("/me/profile")
    public ThongTinCaNhan capNhatThongTinCaNhan(
            Authentication authentication,
            @RequestBody ThongTinCaNhan thongTin
    ) {
        return nhanVienService.capNhatThongTinCaNhan(authentication.getName(), thongTin);
    }
}
