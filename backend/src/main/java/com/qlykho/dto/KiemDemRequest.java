package com.qlykho.dto;

import java.util.List;

public record KiemDemRequest(List<Dong> chiTiet) {
    public record Dong(Long id, Integer thucLay) {}
}
