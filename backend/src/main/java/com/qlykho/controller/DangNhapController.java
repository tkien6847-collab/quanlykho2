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
import com.qlykho.security.AuthCookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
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
    private final AuthCookie authCookie;

    public DangNhapController(
            DangNhapService dangNhapService,
            NhanVienService nhanVienService,
            TaiKhoanService taiKhoanService,
            AuthCookie authCookie
    ) {
        this.dangNhapService = dangNhapService;
        this.nhanVienService = nhanVienService;
        this.taiKhoanService = taiKhoanService;
        this.authCookie = authCookie;
    }

    @PostMapping("/login")
    public DangNhapResponse dangNhap(@RequestBody DangNhapRequest request, HttpServletRequest httpRequest,
                                      HttpServletResponse httpResponse) {
        DangNhapResponse login = dangNhapService.dangNhap(request);
        httpResponse.addHeader(HttpHeaders.SET_COOKIE, authCookie.set(login.accessToken(), httpRequest));
        return login;
    }

    @PostMapping("/logout")
    public void dangXuat(HttpServletRequest request, HttpServletResponse response, Authentication authentication) {
        dangNhapService.dangXuat(authentication.getName());
        response.addHeader(HttpHeaders.SET_COOKIE, authCookie.clear(request));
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
