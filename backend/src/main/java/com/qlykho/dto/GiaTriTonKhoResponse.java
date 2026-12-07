package com.qlykho.dto;

import java.math.BigDecimal;
import java.util.List;

public record GiaTriTonKhoResponse(BigDecimal tongGiaTri, long soLuongChuaCoGiaVon, List<DanhMuc> theoDanhMuc) {
    public record DanhMuc(Integer maDM, String tenDM, BigDecimal giaTri) {}
}
