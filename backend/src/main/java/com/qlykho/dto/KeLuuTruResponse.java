package com.qlykho.dto;

import java.util.List;

public record KeLuuTruResponse(
        String maKe,
        Integer soTang,
        Integer soOViTang,
        Integer sucChuaMoiO,
        List<Integer> danhMucChoPhep
) {
}
