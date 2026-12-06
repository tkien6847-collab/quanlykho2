package com.qlykho.dto;

public record TaiKhoanIdentityResponse(
        String tenDangNhap,
        Integer maVaiTro,
        String tenVaiTro,
        Integer maNV,
        boolean canDoiMatKhau
) {
}
