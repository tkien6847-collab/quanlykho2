package com.qlykho.dto;

import java.math.BigDecimal;

public record ChiTietPhieuXuatRequest(
        String maHH,
        Integer soLuongXuat,
        BigDecimal donGiaXuat
) {
}
