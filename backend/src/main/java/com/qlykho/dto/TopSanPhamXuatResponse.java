package com.qlykho.dto;

import java.time.LocalDate;
import java.util.List;

public record TopSanPhamXuatResponse(LocalDate tuNgay, LocalDate denNgay, List<SanPham> sanPham) {
    public record SanPham(String maHH, String tenHH, long soLuongXuat) {}
}
