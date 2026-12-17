package com.qlykho.controller;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PutMapping;
import com.qlykho.service.DangNhapService;
import com.qlykho.dto.CapNhatTrangThaiRequest;
import com.qlykho.dto.TaoPhieuNhapRequest;
import com.qlykho.entity.PhieuNhap;
import com.qlykho.service.PhieuNhapService;
import com.qlykho.service.NhanVienService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/phieu-nhap")
public class PhieuNhapController {
    private final PhieuNhapService phieuNhapService;

    private final DangNhapService identity;
    private final NhanVienService nhanVienService;

    public PhieuNhapController(PhieuNhapService phieuNhapService, DangNhapService identity, NhanVienService nhanVienService) {
        this.identity = identity;
        this.phieuNhapService = phieuNhapService;
        this.nhanVienService = nhanVienService;
    }

    @GetMapping
    public List<PhieuNhap> layDanhSachPhieuNhap() {
        return phieuNhapService.layDanhSachPhieuNhap();
    }

    @PostMapping
    public ResponseEntity<PhieuNhap> taoPhieuNhap(@RequestBody TaoPhieuNhapRequest request, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(phieuNhapService.luu(null, request, identity.layDanhTinh(auth.getName()).maNV()));
    }

    @PostMapping("/tao-va-gui-duyet")
    public ResponseEntity<PhieuNhap> taoVaGuiDuyet(@RequestBody TaoPhieuNhapRequest request, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                phieuNhapService.taoVaGuiDuyet(request, identity.layDanhTinh(auth.getName()).maNV()));
    }

    @PutMapping("/{id}")
    public PhieuNhap sua(@PathVariable Integer id, @RequestBody TaoPhieuNhapRequest request, Authentication auth) {
        return phieuNhapService.luu(id, request, identity.layDanhTinh(auth.getName()).maNV());
    }

    @PostMapping("/{id}/gui-duyet")
    public PhieuNhap guiDuyet(@PathVariable Integer id, Authentication auth) {
        return phieuNhapService.guiDuyet(id, identity.layDanhTinh(auth.getName()).maNV());
    }

    @PatchMapping("/{maPN}/trang-thai")
    public PhieuNhap capNhatTrangThai(
            @PathVariable Integer maPN,
            @RequestBody CapNhatTrangThaiRequest request, Authentication auth
    ) {
        String hoTen = nhanVienService.layThongTinCaNhan(auth.getName()).hoTen();
        return phieuNhapService.xetDuyet(maPN, request, hoTen.isBlank() ? "Chưa cập nhật họ tên" : hoTen);
    }
}
