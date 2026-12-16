-- Chay mot lan truoc khi khoi dong backend moi. Sao luu CSDL truoc khi chay.
-- MaNV la khoa noi bo va khong duoc doi, vi tai khoan/phieu dang tham chieu no.
-- SoHienThi la so NV nguoi dung thay: 1, 2, 3... theo thu tu MaNV cu.

ALTER TABLE NHANVIEN ADD COLUMN SoHienThi INT NULL;

UPDATE NHANVIEN n
JOIN (
    SELECT MaNV, ROW_NUMBER() OVER (ORDER BY MaNV) AS soMoi
    FROM NHANVIEN
) x ON x.MaNV = n.MaNV
SET n.SoHienThi = x.soMoi;

ALTER TABLE NHANVIEN ADD UNIQUE KEY UK_NHANVIEN_SoHienThi (SoHienThi);

CREATE TABLE IF NOT EXISTS SO_NHAN_VIEN_COUNTER (
    Id INT PRIMARY KEY,
    SoCuoi INT NOT NULL
);

INSERT INTO SO_NHAN_VIEN_COUNTER (Id, SoCuoi)
SELECT 1, COALESCE(MAX(SoHienThi), 0) FROM NHANVIEN
ON DUPLICATE KEY UPDATE SoCuoi = GREATEST(SoCuoi, VALUES(SoCuoi));
