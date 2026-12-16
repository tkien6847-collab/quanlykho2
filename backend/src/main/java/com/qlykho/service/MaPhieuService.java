package com.qlykho.service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class MaPhieuService {
    private static final DateTimeFormatter DATE = DateTimeFormatter.BASIC_ISO_DATE;
    private final JdbcTemplate jdbc;

    public MaPhieuService(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    // Called within the document transaction. The counter row is locked until commit.
    public String next(String prefix, LocalDate date) {
        String key = prefix + "-" + date.format(DATE);
        jdbc.update("INSERT INTO MA_PHIEU_COUNTER (Khoa, SoCuoi) VALUES (?, 0) " +
                "ON DUPLICATE KEY UPDATE SoCuoi = SoCuoi", key);
        Integer current = jdbc.queryForObject(
                "SELECT SoCuoi FROM MA_PHIEU_COUNTER WHERE Khoa = ? FOR UPDATE", Integer.class, key);
        int next = current + 1;
        jdbc.update("UPDATE MA_PHIEU_COUNTER SET SoCuoi = ? WHERE Khoa = ?", next, key);
        return key + "-" + String.format(java.util.Locale.ROOT, "%03d", next);
    }
}
