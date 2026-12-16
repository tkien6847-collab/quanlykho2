package com.qlykho.controller;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PutMapping;
import com.qlykho.service.DangNhapService;
import com.qlykho.dto.KiemDemRequest;
import com.qlykho.dto.CapNhatTrangThaiRequest;
import com.qlykho.dto.TaoPhieuXuatRequest;
import com.qlykho.entity.PhieuXuat;
import com.qlykho.service.PhieuXuatService;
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
@RequestMapping("/api/phieu-xuat")
public class PhieuXuatController {
    private final PhieuXuatService phieuXuatService;

    private final DangNhapService identity;
    private final NhanVienService nhanVienService;

    public PhieuXuatController(PhieuXuatService phieuXuatService, DangNhapService identity, NhanVienService nhanVienService) {
        this.identity = identity;
        this.phieuXuatService = phieuXuatService;
        this.nhanVienService = nhanVienService;
    }

    @GetMapping
    public List<PhieuXuat> layDanhSachPhieuXuat() {
        return phieuXuatService.layDanhSachPhieuXuat();
    }

    @PostMapping
    public ResponseEntity<PhieuXuat> taoPhieuXuat(@RequestBody TaoPhieuXuatRequest request, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(phieuXuatService.luu(null, request, identity.layDanhTinh(auth.getName()).maNV()));
    }

    @PutMapping("/{id}")
    public PhieuXuat sua(@PathVariable Integer id, @RequestBody TaoPhieuXuatRequest request, Authentication auth) {
        return phieuXuatService.luu(id, request, identity.layDanhTinh(auth.getName()).maNV());
    }

    @PostMapping("/{id}/gui-duyet")
    public PhieuXuat guiDuyet(@PathVariable Integer id,
                              @RequestBody(required = false) KiemDemRequest counts,
                              Authentication auth) {
        return phieuXuatService.guiDuyet(id, counts, identity.layDanhTinh(auth.getName()).maNV());
    }

    @PatchMapping("/{maPX}/trang-thai")
    public PhieuXuat capNhatTrangThai(
            @PathVariable Integer maPX,
            @RequestBody CapNhatTrangThaiRequest request, Authentication auth
    ) {
        String hoTen = nhanVienService.layThongTinCaNhan(auth.getName()).hoTen();
        return phieuXuatService.xetDuyet(maPX, request, hoTen.isBlank() ? "Chưa cập nhật họ tên" : hoTen);
    }
}
