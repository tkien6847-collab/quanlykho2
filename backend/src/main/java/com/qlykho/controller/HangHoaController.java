package com.qlykho.controller;

import com.qlykho.dto.CapNhatTrangThaiRequest;
import com.qlykho.entity.HangHoa;
import com.qlykho.dto.NhaCungCapHangHoaResponse;
import com.qlykho.service.HangHoaService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/hang-hoa")
public class HangHoaController {
    private final HangHoaService hangHoaService;

    public HangHoaController(HangHoaService hangHoaService) {
        this.hangHoaService = hangHoaService;
    }

    @GetMapping
    public List<HangHoa> layDanhSachHangHoa() {
        return hangHoaService.layDanhSachHangHoa();
    }

    @GetMapping("/nha-cung-cap")
    public List<NhaCungCapHangHoaResponse> nhaCungCapDangHoatDong(@RequestParam String maHH) {
        return hangHoaService.nhaCungCapDangHoatDong(maHH);
    }

    @GetMapping("/tra-cuu")
    public List<HangHoa> traCuuTonKho(
            @RequestParam String tenDanhMuc,
            @RequestParam String trangThai
    ) {
        return hangHoaService.traCuuTonKho(tenDanhMuc, trangThai);
    }

    @GetMapping("/danh-muc/{maDM}")
    public List<HangHoa> timHangHoaTheoDanhMuc(@PathVariable Integer maDM) {
        return hangHoaService.timHangHoaTheoDanhMuc(maDM);
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<HangHoa> themHangHoa(@RequestBody HangHoa hangHoa) {
        return ResponseEntity.status(HttpStatus.CREATED).body(hangHoaService.themHangHoa(hangHoa, null));
    }

    @PostMapping(value = "/nhap-excel", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<java.util.Map<String, Integer>> nhapTuExcel(@RequestPart("file") MultipartFile file) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(java.util.Map.of("soSanPham", hangHoaService.nhapTuExcel(file)));
    }

    @GetMapping(value = "/mau-excel", produces = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    public ResponseEntity<byte[]> mauExcel() {
        return ResponseEntity.ok()
                .header("Content-Disposition", "attachment; filename=mo-ta-san-pham.xlsx")
                .body(hangHoaService.mauExcel());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<HangHoa> themHangHoaVoiAnh(@RequestPart HangHoa hangHoa,
            @RequestPart(required = false) MultipartFile anh) {
        hangHoa.setHinhAnh(null);
        return ResponseEntity.status(HttpStatus.CREATED).body(hangHoaService.themHangHoa(hangHoa, anh));
    }

    @PutMapping(value = "/{maHH}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public HangHoa capNhatHangHoa(@PathVariable String maHH, @RequestBody HangHoa hangHoa) {
        return hangHoaService.capNhatHangHoa(maHH, hangHoa, null, false);
    }

    @PutMapping(value = "/{maHH}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public HangHoa capNhatHangHoaVoiAnh(@PathVariable String maHH, @RequestPart HangHoa hangHoa,
            @RequestPart(required = false) MultipartFile anh, @RequestParam(defaultValue = "false") boolean xoaAnh) {
        hangHoa.setHinhAnh(null);
        return hangHoaService.capNhatHangHoa(maHH, hangHoa, anh, !xoaAnh);
    }

    @PatchMapping("/{maHH}/trang-thai")
    public HangHoa capNhatTrangThai(@PathVariable String maHH, @RequestBody CapNhatTrangThaiRequest request) {
        return hangHoaService.capNhatTrangThai(maHH, request.trangThai());
    }

    @DeleteMapping("/{maHH}")
    public ResponseEntity<Void> xoaHangHoa(@PathVariable String maHH) {
        hangHoaService.xoaHangHoa(maHH);
        return ResponseEntity.noContent().build();
    }
}
