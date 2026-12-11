package com.qlykho.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;

public record DangNhapResponse(
        @JsonIgnore String accessToken,
        String tenDangNhap,
        Integer maVaiTro,
        String tenVaiTro,
        Integer maNV,
        boolean canDoiMatKhau
) {
}
