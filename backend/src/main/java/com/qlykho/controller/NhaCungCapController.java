package com.qlykho.controller;

import com.qlykho.dto.CapNhatTrangThaiRequest;
import com.qlykho.entity.NhaCungCap;
import com.qlykho.entity.MaHangNhaCungCap;
import com.qlykho.dto.CapNhatMatHangNhaCungCapRequest;
import com.qlykho.dto.CapNhatLienHeNhaCungCapRequest;
import com.qlykho.service.NhaCungCapService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/nha-cung-cap")
public class NhaCungCapController {
    private final NhaCungCapService nhaCungCapService;

    public NhaCungCapController(NhaCungCapService nhaCungCapService) {
        this.nhaCungCapService = nhaCungCapService;
    }

    @GetMapping
    public List<NhaCungCap> layDanhSachNhaCungCap() {
        return nhaCungCapService.layDanhSachNhaCungCap();
    }

    @PostMapping
    public ResponseEntity<NhaCungCap> themNhaCungCap(@RequestBody NhaCungCap nhaCungCap) {
        return ResponseEntity.status(HttpStatus.CREATED).body(nhaCungCapService.themNhaCungCap(nhaCungCap));
    }

    @GetMapping("/{maNCC}/hang-hoa")
    public List<String> layMatHang(@PathVariable Integer maNCC) {
        return nhaCungCapService.layMaHangHoa(maNCC);
    }

    @GetMapping("/{maNCC}/sku")
    public List<MaHangNhaCungCap> laySku(@PathVariable Integer maNCC) {
        return nhaCungCapService.laySku(maNCC);
    }

    @GetMapping("/sku/lookup")
    public List<MaHangNhaCungCap> timSku(@RequestParam String maSku) {
        return nhaCungCapService.timSku(maSku);
    }

    @PutMapping("/{maNCC}/sku")
    public ResponseEntity<MaHangNhaCungCap> luuSku(@PathVariable Integer maNCC,
            @RequestBody java.util.Map<String, String> request) {
        MaHangNhaCungCap saved = nhaCungCapService.luuSku(maNCC, request.get("maHH"), request.get("maSku"));
        return saved == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(saved);
    }

    @PutMapping("/{maNCC}/hang-hoa")
    public List<String> capNhatMatHang(@PathVariable Integer maNCC, @RequestBody CapNhatMatHangNhaCungCapRequest request) {
        return nhaCungCapService.capNhatMatHang(maNCC, request.maHangHoa());
    }

    @PutMapping("/{maNCC}/lien-he")
    public NhaCungCap capNhatLienHe(@PathVariable Integer maNCC, @RequestBody CapNhatLienHeNhaCungCapRequest request) {
        return nhaCungCapService.capNhatLienHe(maNCC, request);
    }

    @PatchMapping("/{maNCC}/trang-thai")
    public NhaCungCap capNhatTrangThai(
            @PathVariable("maNCC") Integer maNCC,
            @RequestBody CapNhatTrangThaiRequest request
    ) {
        return nhaCungCapService.capNhatTrangThai(maNCC, request.trangThai());
    }

    @DeleteMapping("/{maNCC}")
    public ResponseEntity<Void> xoaNhaCungCap(@PathVariable Integer maNCC) {
        nhaCungCapService.xoaNhaCungCap(maNCC);
        return ResponseEntity.noContent().build();
    }
}
