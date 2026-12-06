package com.qlykho.dto;

import com.qlykho.entity.DongNhapKho;
import com.qlykho.entity.TonLo;
import com.qlykho.entity.PhieuNhap;

import java.util.List;

public record PhieuNhapChiTietResponse(
        PhieuNhap phieuNhap,
        List<DongNhapKho> chiTiet,
        List<TonLo> catHang
) {
}
