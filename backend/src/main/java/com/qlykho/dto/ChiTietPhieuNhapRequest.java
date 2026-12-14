package com.qlykho.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record ChiTietPhieuNhapRequest(
        String maHH,
        Integer soLuongNhap,
        BigDecimal donGiaNhap,
        String maLo,
        String tinhTrang,
        LocalDate ngaySanXuat,
        LocalDate hanSuDung,
        List<PhanBoViTriNhapRequest> phanBoViTri,
        String tenHH,
        String donViTinh,
        Integer maDM
) {
}
