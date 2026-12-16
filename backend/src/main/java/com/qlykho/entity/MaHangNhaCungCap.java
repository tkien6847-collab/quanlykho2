package com.qlykho.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "MA_HANG_NHA_CUNG_CAP", uniqueConstraints = @UniqueConstraint(columnNames = {"MaNCC", "MaSku"}))
public class MaHangNhaCungCap {
    @Id
    @Column(name = "Id", length = 150)
    private String id;
    @Column(name = "MaNCC", nullable = false)
    private Integer maNCC;
    @Column(name = "MaHH", nullable = false, length = 128)
    private String maHH;
    @Column(name = "MaSku", nullable = false, length = 128)
    private String maSku;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public Integer getMaNCC() { return maNCC; }
    public void setMaNCC(Integer maNCC) { this.maNCC = maNCC; }
    public String getMaHH() { return maHH; }
    public void setMaHH(String maHH) { this.maHH = maHH; }
    public String getMaSku() { return maSku; }
    public void setMaSku(String maSku) { this.maSku = maSku; }
}
