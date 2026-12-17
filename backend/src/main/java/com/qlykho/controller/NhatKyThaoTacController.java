package com.qlykho.controller;

import com.qlykho.dto.NhatKyThaoTacPageResponse;
import com.qlykho.service.NhatKyThaoTacService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/nhat-ky")
public class NhatKyThaoTacController {
    private final NhatKyThaoTacService service;

    public NhatKyThaoTacController(NhatKyThaoTacService service) {
        this.service = service;
    }

    @GetMapping
    public NhatKyThaoTacPageResponse timKiem(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String phanHe,
            @RequestParam(required = false) String hanhDong,
            @RequestParam(required = false) String trangThai,
            @RequestParam(required = false) String vaiTro,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate tuNgay,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate denNgay
    ) {
        return service.timKiem(page, size, keyword, phanHe, hanhDong, trangThai, vaiTro, tuNgay, denNgay);
    }
}
