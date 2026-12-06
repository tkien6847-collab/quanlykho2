package com.qlykho.service;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class PhieuKhoSchema implements ApplicationRunner {
    private final JdbcTemplate jdbc;

    public PhieuKhoSchema(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    @Override
    public void run(ApplicationArguments args) {
        allowOtherSource("PHIEUNHAP", "MaNCC");
        allowOtherSource("PHIEUXUAT", "MaKH");
        // Keep old receipts and their original dates, quantities and expiry.
        jdbc.update("""
                INSERT INTO DONGNHAPKHO (maPN, maHH, soLuongNhap, donGiaNhap, hanSuDung)
                SELECT d.MaPN, d.MaHH, d.SoLuongNhap, d.DonGiaNhap, d.HSD
                FROM CHITIETPHIEUNHAP d JOIN PHIEUNHAP p ON p.MaPN=d.MaPN
                WHERE p.loai IS NULL AND NOT EXISTS
                    (SELECT 1 FROM DONGNHAPKHO n WHERE n.maPN=d.MaPN AND n.maHH=d.MaHH)
                """);
        // Only the current physical balance is known for pre-lot inventory.
        jdbc.update("""
                INSERT INTO TONLO (maHH, maLo, tinhTrang, viTri, viTriNhap, soLuongNhap, conLai)
                SELECT h.MaHH, 'Tồn đầu kỳ', 'Đạt', h.ViTriKe, h.ViTriKe, h.SoLuongTon, h.SoLuongTon
                FROM HANGHOA h WHERE h.SoLuongTon > 0 AND NOT EXISTS
                    (SELECT 1 FROM TONLO t WHERE t.maHH=h.MaHH)
                """);
    }

    private void allowOtherSource(String table, String column) {
        String columnType = jdbc.query("""
                SELECT COLUMN_TYPE FROM information_schema.columns
                WHERE table_schema=DATABASE() AND LOWER(table_name)=LOWER(?)
                  AND column_name=? AND is_nullable='NO'
                """, rs -> rs.next() ? rs.getString(1) : null, table, column);
        if (columnType != null) jdbc.execute("ALTER TABLE " + table + " MODIFY " + column + " " + columnType + " NULL");
    }
}
