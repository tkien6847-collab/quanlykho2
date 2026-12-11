-- Du lieu khoi tao cho he thong Quan ly kho (MySQL 8+).
-- Chay sau khi schema da duoc tao boi Spring Boot/Hibernate (ddl-auto=update).
-- Mat khau mac dinh admin la Admin@12345; chuoi duoi day la BCrypt strength 10.

USE qlykho;

SET NAMES utf8mb4;

-- Tao/cap nhat vai tro quan tri; cac vai tro quan ly va nhan vien duoc tao rieng.
INSERT INTO VAITRO (MaVaiTro, MoTa, TenVaiTro)
VALUES (1, 'Quản trị hệ thống', 'Quản trị viên')
ON DUPLICATE KEY UPDATE
    MoTa = VALUES(MoTa),
    TenVaiTro = VALUES(TenVaiTro);

-- Tao danh muc mau; khong thay doi danh muc da ton tai khi chay lai script.
INSERT INTO DANHMUC (TenDM, MoTa, TrangThai)
VALUES
    ('Thiết bị đóng gói', 'Vật tư phục vụ đóng gói và niêm phong hàng hóa.', 'Hoạt động'),
    ('Văn phòng phẩm kho', 'Vật dụng ghi chép, in ấn và nhận diện hàng hóa.', 'Hoạt động'),
    ('Dụng cụ bốc xếp', 'Dụng cụ hỗ trợ di chuyển và sắp xếp hàng hóa.', 'Hoạt động'),
    ('Thiết bị bảo hộ', 'Trang bị bảo hộ cá nhân cho nhân viên kho.', 'Hoạt động'),
    ('Vật tư vệ sinh', 'Dụng cụ và vật tư vệ sinh khu vực kho.', 'Hoạt động'),
    ('Thiết bị điện kho', 'Thiết bị điện và chiếu sáng sử dụng trong kho.', 'Hoạt động'),
    ('Vật tư sửa chữa', 'Dụng cụ sửa chữa và bảo trì thiết bị kho.', 'Hoạt động'),
    ('Bao bì lưu trữ', 'Bao bì và vật chứa phục vụ lưu trữ hàng hóa.', 'Hoạt động')
ON DUPLICATE KEY UPDATE TenDM = VALUES(TenDM);

-- Tao 20 mat hang mau, ton kho bang 0 va khong gan vi tri ke.
INSERT INTO HANGHOA (MaHH, TenHH, DonViTinh, DonGia, SoLuongTon, TrangThai, MaDM)
SELECT san_pham.MaHH, san_pham.TenHH, san_pham.DonViTinh, san_pham.DonGia,
       0, 'Hoạt động', danh_muc.MaDM
FROM (
    SELECT '900001' AS MaHH, 'Băng keo OPP trong' AS TenHH, 'Cuộn' AS DonViTinh, 18000 AS DonGia, 'Thiết bị đóng gói' AS TenDM
    UNION ALL SELECT '900002', 'Màng PE quấn hàng', 'Cuộn', 95000, 'Thiết bị đóng gói'
    UNION ALL SELECT '900003', 'Dây đai PP', 'Cuộn', 125000, 'Thiết bị đóng gói'
    UNION ALL SELECT '900004', 'Giấy in A4', 'Ram', 78000, 'Văn phòng phẩm kho'
    UNION ALL SELECT '900005', 'Bút lông dầu', 'Cây', 12000, 'Văn phòng phẩm kho'
    UNION ALL SELECT '900006', 'Tem nhãn mã vạch', 'Cuộn', 45000, 'Văn phòng phẩm kho'
    UNION ALL SELECT '900007', 'Xe đẩy hàng 4 bánh', 'Chiếc', 1850000, 'Dụng cụ bốc xếp'
    UNION ALL SELECT '900008', 'Pallet nhựa', 'Chiếc', 420000, 'Dụng cụ bốc xếp'
    UNION ALL SELECT '900009', 'Thang nhôm 4 bậc', 'Chiếc', 890000, 'Dụng cụ bốc xếp'
    UNION ALL SELECT '900010', 'Găng tay bảo hộ', 'Đôi', 35000, 'Thiết bị bảo hộ'
    UNION ALL SELECT '900011', 'Áo phản quang', 'Chiếc', 115000, 'Thiết bị bảo hộ'
    UNION ALL SELECT '900012', 'Giày bảo hộ', 'Đôi', 560000, 'Thiết bị bảo hộ'
    UNION ALL SELECT '900013', 'Chổi vệ sinh công nghiệp', 'Cây', 68000, 'Vật tư vệ sinh'
    UNION ALL SELECT '900014', 'Nước lau sàn', 'Can', 92000, 'Vật tư vệ sinh'
    UNION ALL SELECT '900015', 'Đèn LED nhà kho', 'Bộ', 235000, 'Thiết bị điện kho'
    UNION ALL SELECT '900016', 'Ổ cắm điện công nghiệp', 'Cái', 185000, 'Thiết bị điện kho'
    UNION ALL SELECT '900017', 'Bộ tua vít đa năng', 'Bộ', 145000, 'Vật tư sửa chữa'
    UNION ALL SELECT '900018', 'Kìm cắt đa năng', 'Cái', 98000, 'Vật tư sửa chữa'
    UNION ALL SELECT '900019', 'Thùng carton 5 lớp', 'Cái', 22000, 'Bao bì lưu trữ'
    UNION ALL SELECT '900020', 'Túi zip đựng hàng', 'Gói', 32000, 'Bao bì lưu trữ'
) AS san_pham
JOIN DANHMUC danh_muc ON danh_muc.TenDM = san_pham.TenDM
LEFT JOIN HANGHOA da_co ON da_co.MaHH = san_pham.MaHH
WHERE da_co.MaHH IS NULL;

-- Tao ho so nhan vien quan tri neu tai khoan admin chua ton tai.
INSERT INTO NHANVIEN (HoTen, ChucVu)
SELECT _utf8mb4 0x5175E1BAA36E207472E1BB8B207669C3AA6E, _utf8mb4 0x5175E1BAA36E207472E1BB8B207669C3AA6E
WHERE NOT EXISTS (SELECT 1 FROM TAIKHOAN WHERE TenDangNhap = 'adminso2')
  AND NOT EXISTS (
      SELECT 1 FROM NHANVIEN
      WHERE HoTen = 'Quản trị viên' AND ChucVu = 'Quản trị viên'
        AND MaNV NOT IN (SELECT MaNV FROM TAIKHOAN)
  );

-- Tao tai khoan admin. MaNV duoc chon la ho so quan tri chua gan tai khoan.
-- ON DUPLICATE KEY UPDATE la no-op de chay lai script khong doi mat khau hien co.
INSERT INTO TAIKHOAN (TenDangNhap, MatKhau, TrangThai, MaVaiTro, MaNV, SuperAdmin)
SELECT 'adminso2',
       '$2a$10$tDZGsMblgdF3oKFs6yrGfuo08wE.1B23A5kq9Bq.CzPWxCquRSp3.',
       _utf8mb4 0x486FE1BAA17420C491E1BB996E67,
       (SELECT MaVaiTro FROM VAITRO WHERE TenVaiTro = 'Quản trị viên' LIMIT 1),
       (SELECT nv.MaNV
        FROM NHANVIEN nv
        WHERE nv.ChucVu = 'Quản trị viên'
          AND NOT EXISTS (SELECT 1 FROM TAIKHOAN tk WHERE tk.MaNV = nv.MaNV)
        ORDER BY nv.MaNV
        LIMIT 1),
       TRUE
WHERE NOT EXISTS (SELECT 1 FROM TAIKHOAN WHERE TenDangNhap = 'adminso2')
ON DUPLICATE KEY UPDATE TenDangNhap = VALUES(TenDangNhap);

-- Nâng cấp tài khoản admin khởi tạo đã tồn tại trước khi có cột SuperAdmin.
UPDATE TAIKHOAN
SET SuperAdmin = TRUE
WHERE TenDangNhap = 'adminso2'
  AND MaVaiTro = (SELECT MaVaiTro FROM VAITRO WHERE TenVaiTro = 'Quản trị viên' LIMIT 1);
