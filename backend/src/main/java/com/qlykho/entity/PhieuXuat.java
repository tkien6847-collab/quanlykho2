package com.qlykho.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "PHIEUXUAT")
public class PhieuXuat {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MaPX")
    private Integer maPX;

    @Transient
    private String tenNguoiLap;
    @Transient
    private Integer soNguoiLap;

    public Integer getSoNguoiLap() { return soNguoiLap; }
    public void setSoNguoiLap(Integer soNguoiLap) { this.soNguoiLap = soNguoiLap; }

    public String getTenNguoiLap() { return tenNguoiLap; }
    public void setTenNguoiLap(String tenNguoiLap) { this.tenNguoiLap = tenNguoiLap; }

    @Column(name = "MaPhieu", length = 32, unique = true)
    private String maPhieu;

    public String getMaPhieu() { return maPhieu; }
    public void setMaPhieu(String maPhieu) { this.maPhieu = maPhieu; }

    @Column(name = "NgayXuat", nullable = false)
    private LocalDate ngayXuat;

    @Column(name = "TongTien", nullable = false, precision = 18, scale = 0)
    private BigDecimal tongTien = BigDecimal.ZERO;

    @Column(name = "GhiChu", length = 200)
    private String ghiChu;

    @Column(name = "MaNV", nullable = false)
    private Integer maNV;

    @Column(name = "MaKH")
    private Integer maKH;

    @Column(name = "TrangThai", nullable = false, length = 20)
    private String trangThai;

    @Column(length = 30)
    private String loai;

    @Column
    private Integer maNCC;

    @Column(length = 100)
    private String khoDoiUng;

    @Column(length = 200)
    private String lyDoTra;

    @Column(length = 50)
    private String nguoiDuyet;

    @Column
    private java.time.LocalDateTime lucDuyet;

    public String getLoai() { return loai; }
    public void setLoai(String loai) { this.loai = loai; }
    public Integer getMaNCC() { return maNCC; }
    public void setMaNCC(Integer maNCC) { this.maNCC = maNCC; }
    public String getKhoDoiUng() { return khoDoiUng; }
    public void setKhoDoiUng(String khoDoiUng) { this.khoDoiUng = khoDoiUng; }
    public String getLyDoTra() { return lyDoTra; }
    public void setLyDoTra(String lyDoTra) { this.lyDoTra = lyDoTra; }
    public String getNguoiDuyet() { return nguoiDuyet; }
    public void setNguoiDuyet(String nguoiDuyet) { this.nguoiDuyet = nguoiDuyet; }
    public java.time.LocalDateTime getLucDuyet() { return lucDuyet; }
    public void setLucDuyet(java.time.LocalDateTime lucDuyet) { this.lucDuyet = lucDuyet; }

    @Column(length = 100)
    private String nguoiNhanHang;

    @Column(length = 200)
    private String diaChiGiao;

    public String getNguoiNhanHang() { return nguoiNhanHang; }
    public void setNguoiNhanHang(String nguoiNhanHang) { this.nguoiNhanHang = nguoiNhanHang; }
    public String getDiaChiGiao() { return diaChiGiao; }
    public void setDiaChiGiao(String diaChiGiao) { this.diaChiGiao = diaChiGiao; }

    public PhieuXuat() {
    }

    public Integer getMaPX() { return maPX; }
    public void setMaPX(Integer maPX) { this.maPX = maPX; }
    public LocalDate getNgayXuat() { return ngayXuat; }
    public void setNgayXuat(LocalDate ngayXuat) { this.ngayXuat = ngayXuat; }
    public BigDecimal getTongTien() { return tongTien; }
    public void setTongTien(BigDecimal tongTien) { this.tongTien = tongTien; }
    public String getGhiChu() { return ghiChu; }
    public void setGhiChu(String ghiChu) { this.ghiChu = ghiChu; }
    public Integer getMaNV() { return maNV; }
    public void setMaNV(Integer maNV) { this.maNV = maNV; }
    public Integer getMaKH() { return maKH; }
    public void setMaKH(Integer maKH) { this.maKH = maKH; }
    public String getTrangThai() { return trangThai; }
    public void setTrangThai(String trangThai) { this.trangThai = trangThai; }
}
