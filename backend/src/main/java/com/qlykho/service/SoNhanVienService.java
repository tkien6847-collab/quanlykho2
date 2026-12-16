package com.qlykho.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class SoNhanVienService {
    private final JdbcTemplate jdbc;

    public SoNhanVienService(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public int next() {
        Integer unmigrated = jdbc.queryForObject(
                "SELECT COUNT(*) FROM NHANVIEN WHERE SoHienThi IS NULL", Integer.class);
        if (unmigrated != null && unmigrated > 0) {
            throw new IllegalStateException("Cần chạy database/so-nhan-vien-migration.sql trước khi tạo nhân viên mới.");
        }
        jdbc.update("INSERT INTO SO_NHAN_VIEN_COUNTER (Id, SoCuoi) VALUES (1, 0) " +
                "ON DUPLICATE KEY UPDATE SoCuoi = SoCuoi");
        int current = jdbc.queryForObject(
                "SELECT SoCuoi FROM SO_NHAN_VIEN_COUNTER WHERE Id = 1 FOR UPDATE", Integer.class);
        int next = current + 1;
        jdbc.update("UPDATE SO_NHAN_VIEN_COUNTER SET SoCuoi = ? WHERE Id = 1", next);
        return next;
    }
}
