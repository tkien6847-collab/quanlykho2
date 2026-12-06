package com.qlykho.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "nhat_ky_thao_tac")
public class NhatKyThaoTac {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String nguoiThucHien;

    private Long taiKhoanId;

    @Column(nullable = false, length = 40)
    private String phanHe;

    @Column(nullable = false, length = 40)
    private String hanhDong;

    @Column(nullable = false, length = 255)
    private String banGhiTacDong;

    @Column(nullable = false, length = 500)
    private String chiTiet;

    @Column(columnDefinition = "TEXT")
    private String duLieuCu;

    @Column(columnDefinition = "TEXT")
    private String duLieuMoi;

    @Column(nullable = false)
    private LocalDateTime thoiGian;

    @PrePersist
    void setThoiGianMacDinh() {
        if (thoiGian == null) {
            thoiGian = LocalDateTime.now();
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNguoiThucHien() { return nguoiThucHien; }
    public void setNguoiThucHien(String nguoiThucHien) { this.nguoiThucHien = nguoiThucHien; }
    public Long getTaiKhoanId() { return taiKhoanId; }
    public void setTaiKhoanId(Long taiKhoanId) { this.taiKhoanId = taiKhoanId; }
    public String getPhanHe() { return phanHe; }
    public void setPhanHe(String phanHe) { this.phanHe = phanHe; }
    public String getHanhDong() { return hanhDong; }
    public void setHanhDong(String hanhDong) { this.hanhDong = hanhDong; }
    public String getBanGhiTacDong() { return banGhiTacDong; }
    public void setBanGhiTacDong(String banGhiTacDong) { this.banGhiTacDong = banGhiTacDong; }
    public String getChiTiet() { return chiTiet; }
    public void setChiTiet(String chiTiet) { this.chiTiet = chiTiet; }
    public String getDuLieuCu() { return duLieuCu; }
    public void setDuLieuCu(String duLieuCu) { this.duLieuCu = duLieuCu; }
    public String getDuLieuMoi() { return duLieuMoi; }
    public void setDuLieuMoi(String duLieuMoi) { this.duLieuMoi = duLieuMoi; }
    public LocalDateTime getThoiGian() { return thoiGian; }
    public void setThoiGian(LocalDateTime thoiGian) { this.thoiGian = thoiGian; }
}
