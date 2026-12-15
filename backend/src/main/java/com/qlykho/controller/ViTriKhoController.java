package com.qlykho.controller;

import com.qlykho.dto.ChuyenViTriRequest;
import com.qlykho.dto.KeLuuTruResponse;
import com.qlykho.dto.TaoKeLuuTruRequest;
import com.qlykho.entity.HangHoa;
import com.qlykho.entity.ViTriKho;
import com.qlykho.service.ViTriKhoService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/vi-tri-kho")
public class ViTriKhoController {
    private final ViTriKhoService viTriKhoService;

    public ViTriKhoController(ViTriKhoService viTriKhoService) { this.viTriKhoService = viTriKhoService; }

    @GetMapping
    public List<ViTriKho> layDanhSachViTri() { return viTriKhoService.layDanhSachViTri(); }

    @GetMapping("/ton-lo")
    public List<com.qlykho.entity.TonLo> tonLo() { return viTriKhoService.tonLo(); }

    @GetMapping("/day-ke")
    public List<KeLuuTruResponse> layDanhSachDayKe() { return viTriKhoService.layDanhSachDayKe(); }

    @PostMapping("/day-ke")
    public List<ViTriKho> taoDayKe(@RequestBody TaoKeLuuTruRequest request) {
        return viTriKhoService.taoDayKe(request);
    }

    @PutMapping("/day-ke/{maKe}")
    public List<ViTriKho> capNhatDayKe(@PathVariable String maKe, @RequestBody TaoKeLuuTruRequest request) {
        return viTriKhoService.capNhatDayKe(maKe, request);
    }

    @DeleteMapping("/day-ke/{maKe}")
    public void xoaDayKe(@PathVariable String maKe) {
        viTriKhoService.xoaDayKe(maKe);
    }

    @PatchMapping("/hang-hoa/{maHH}")
    public HangHoa chuyenViTri(@PathVariable String maHH, @RequestBody ChuyenViTriRequest request) {
        return viTriKhoService.chuyenViTri(maHH, request.maViTriCode(), request.tuViTri(), request.soLuong());
    }
}
