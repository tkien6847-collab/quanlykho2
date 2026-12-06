package com.qlykho.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ChiTietPhieuNhapRequest(
        String maHH,
        Integer soLuongNhap,
        BigDecimal donGiaNhap,
        String maLo,
        String tinhTrang,
        LocalDate hanSuDung
) {
}
