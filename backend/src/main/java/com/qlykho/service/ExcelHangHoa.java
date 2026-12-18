package com.qlykho.service;

/**
 * Tạo file mẫu .xlsx và đọc file Excel để nhập hàng hóa.
 * Kiểm tra kích thước file, số sheet, tiêu đề cột, giới hạn số dòng và dữ liệu ô;
 * chuyển mỗi dòng hợp lệ thành HangHoa kèm số dòng để service báo lỗi chính xác.
 * Việc lưu hàng hóa và kiểm tra quy tắc nghiệp vụ thuộc HangHoaService.
 */

import com.qlykho.entity.HangHoa;
import java.io.IOException;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

@Component
public class ExcelHangHoa {
    public record ExcelRow(int rowNumber, HangHoa product) {}
    private static final List<String> HEADERS = List.of("Mã hàng hóa", "Tên hàng hóa", "Đơn vị tính", "Đơn giá", "Danh mục");

    public byte[] template() {
        try (XSSFWorkbook workbook = new XSSFWorkbook(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("San pham");
            Row header = sheet.createRow(0);
            for (int col = 0; col < HEADERS.size(); col++) {
                header.createCell(col).setCellValue(HEADERS.get(col));
                sheet.setColumnWidth(col, 24 * 256);
            }
            sheet.setColumnWidth(1, 36 * 256);
            workbook.write(output);
            return output.toByteArray();
        } catch (IOException exception) {
            throw new IllegalStateException("Không tạo được file mẫu Excel.", exception);
        }
    }

    public List<ExcelRow> read(MultipartFile file) {
        if (file == null || file.isEmpty() || file.getSize() > 50L * 1024 * 1024
                || file.getOriginalFilename() == null || !file.getOriginalFilename().toLowerCase().endsWith(".xlsx")) {
            throw new IllegalArgumentException("Chọn file .xlsx hợp lệ, tối đa 50 MB.");
        }
        try (XSSFWorkbook workbook = new XSSFWorkbook(file.getInputStream())) {
            if (workbook.getNumberOfSheets() != 1) throw new IllegalArgumentException("File Excel cần có đúng một sheet.");
            Sheet sheet = workbook.getSheetAt(0);
            DataFormatter formatter = new DataFormatter();
            Row header = sheet.getRow(0);
            if (header == null || header.getLastCellNum() != HEADERS.size()) {
                throw new IllegalArgumentException("Dòng đầu phải có 5 cột: " + String.join(", ", HEADERS) + ".");
            }
            for (int col = 0; col < HEADERS.size(); col++) {
                if (!HEADERS.get(col).equals(cell(header, col, formatter))) {
                    throw new IllegalArgumentException("Cột " + (col + 1) + " phải là '" + HEADERS.get(col) + "'.");
                }
            }
            List<ExcelRow> products = new ArrayList<>();
            for (int index = 1; index <= sheet.getLastRowNum(); index++) {
                Row row = sheet.getRow(index);
                if (row == null) continue;
                boolean blank = true;
                for (int col = 0; col < HEADERS.size(); col++) blank &= cell(row, col, formatter).isBlank();
                if (blank) continue;
                if (products.size() >= 1000) throw new IllegalArgumentException("Tối đa 1000 sản phẩm mỗi file.");
                if (row.getLastCellNum() > HEADERS.size()) {
                    throw new IllegalArgumentException("Dòng " + (index + 1) + " có cột ngoài mẫu.");
                }
                HangHoa product = new HangHoa();
                product.setMaHH(cell(row, 0, formatter));
                product.setTenHH(cell(row, 1, formatter));
                product.setDonViTinh(cell(row, 2, formatter));
                try {
                    product.setDonGia(new BigDecimal(cell(row, 3, formatter).replace(",", "")));
                } catch (NumberFormatException exception) {
                    throw new IllegalArgumentException("Dòng " + (index + 1) + ": đơn giá không hợp lệ.");
                }
                product.setTenDM(cell(row, 4, formatter));
                products.add(new ExcelRow(index + 1, product));
            }
            if (products.isEmpty()) throw new IllegalArgumentException("File Excel không có sản phẩm nào.");
            return products;
        } catch (IOException | RuntimeException exception) {
            if (exception instanceof IllegalArgumentException) throw (IllegalArgumentException) exception;
            throw new IllegalArgumentException("Không đọc được file .xlsx. Hãy kiểm tra file và thử lại.", exception);
        }
    }

    private String cell(Row row, int column, DataFormatter formatter) {
        Cell cell = row.getCell(column);
        if (cell == null) return "";
        if (cell.getCellType() == org.apache.poi.ss.usermodel.CellType.FORMULA) {
            throw new IllegalArgumentException("File Excel không được chứa công thức.");
        }
        return formatter.formatCellValue(cell).strip();
    }
}
