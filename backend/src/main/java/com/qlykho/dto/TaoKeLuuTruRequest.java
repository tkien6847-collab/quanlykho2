package com.qlykho.dto;

import java.util.List;

public record TaoKeLuuTruRequest(
        String maKe,
        Integer soTang,
        Integer soOViTang,
        Integer sucChuaMoiO,
        List<Integer> danhMucChoPhep
) {
}
