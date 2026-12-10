package com.qlykho.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;

import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "KELUUTRU")
public class KeLuuTru {
    @Id
    @Column(name = "MaKe", length = 20)
    private String maKe;

    @Column(name = "SoTang", nullable = false)
    private Integer soTang;

    @Column(name = "SoOViTang", nullable = false)
    private Integer soOViTang;

    @Column(name = "SucChuaMoiO", nullable = false)
    private Integer sucChuaMoiO;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "KELUUTRU_DANHMUC", joinColumns = @JoinColumn(name = "MaKe"))
    @Column(name = "MaDM", nullable = false)
    private Set<Integer> danhMucChoPhep = new HashSet<>();

    public KeLuuTru() {}

    public String getMaKe() { return maKe; }
    public void setMaKe(String maKe) { this.maKe = maKe; }
    public Integer getSoTang() { return soTang; }
    public void setSoTang(Integer soTang) { this.soTang = soTang; }
    public Integer getSoOViTang() { return soOViTang; }
    public void setSoOViTang(Integer soOViTang) { this.soOViTang = soOViTang; }
    public Integer getSucChuaMoiO() { return sucChuaMoiO; }
    public void setSucChuaMoiO(Integer sucChuaMoiO) { this.sucChuaMoiO = sucChuaMoiO; }
    public Set<Integer> getDanhMucChoPhep() { return danhMucChoPhep; }
    public void setDanhMucChoPhep(Set<Integer> danhMucChoPhep) { this.danhMucChoPhep = danhMucChoPhep; }
}
