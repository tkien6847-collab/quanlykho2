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
@Table(name = "PHIEUNHAP")
public class PhieuNhap {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MaPN")
    private Integer maPN;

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

    @Column(name = "NgayNhap", nullable = false)
    private LocalDate ngayNhap;

    @Column(name = "TongTien", nullable = false, precision = 19, scale = 0)
    private BigDecimal tongTien = BigDecimal.ZERO;

    @Column(name = "GhiChu", length = 200)
    private String ghiChu;

    @Column(name = "MaNV", nullable = false)
    private Integer maNV;

    @Column(name = "MaNCC")
    private Integer maNCC;

    @Column(name = "TrangThai", nullable = false, length = 20)
    private String trangThai;

    @Column(length = 30)
    private String loai;

    @Column
    private Integer maKH;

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
    public Integer getMaKH() { return maKH; }
    public void setMaKH(Integer maKH) { this.maKH = maKH; }
    public String getKhoDoiUng() { return khoDoiUng; }
    public void setKhoDoiUng(String khoDoiUng) { this.khoDoiUng = khoDoiUng; }
    public String getLyDoTra() { return lyDoTra; }
    public void setLyDoTra(String lyDoTra) { this.lyDoTra = lyDoTra; }
    public String getNguoiDuyet() { return nguoiDuyet; }
    public void setNguoiDuyet(String nguoiDuyet) { this.nguoiDuyet = nguoiDuyet; }
    public java.time.LocalDateTime getLucDuyet() { return lucDuyet; }
    public void setLucDuyet(java.time.LocalDateTime lucDuyet) { this.lucDuyet = lucDuyet; }

    public PhieuNhap() {
    }

    public Integer getMaPN() { return maPN; }
    public void setMaPN(Integer maPN) { this.maPN = maPN; }
    public LocalDate getNgayNhap() { return ngayNhap; }
    public void setNgayNhap(LocalDate ngayNhap) { this.ngayNhap = ngayNhap; }
    public BigDecimal getTongTien() { return tongTien; }
    public void setTongTien(BigDecimal tongTien) { this.tongTien = tongTien; }
    public String getGhiChu() { return ghiChu; }
    public void setGhiChu(String ghiChu) { this.ghiChu = ghiChu; }
    public Integer getMaNV() { return maNV; }
    public void setMaNV(Integer maNV) { this.maNV = maNV; }
    public Integer getMaNCC() { return maNCC; }
    public void setMaNCC(Integer maNCC) { this.maNCC = maNCC; }
    public String getTrangThai() { return trangThai; }
    public void setTrangThai(String trangThai) { this.trangThai = trangThai; }
}
