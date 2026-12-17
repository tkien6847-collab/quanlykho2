package com.qlykho.service;

import com.cloudinary.Cloudinary;
import com.qlykho.entity.HangHoa;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AnhHangHoaService {
    private static final Logger log = LoggerFactory.getLogger(AnhHangHoaService.class);
    private static final List<byte[]> IMAGE_HEADERS = List.of("FFD8FF", "89504E470D0A1A0A", "474946383761", "474946383961")
            .stream().map(HexFormat.of()::parseHex).toList();
    private final Cloudinary cloudinary;

    public AnhHangHoaService(@Value("${cloudinary.cloud-name}") String name,
                             @Value("${cloudinary.api-key}") String key,
                             @Value("${cloudinary.api-secret}") String secret,
                             @Value("${cloudinary.upload-prefix:https://api.cloudinary.com}") String uploadPrefix) {
        cloudinary = new Cloudinary(Map.of("cloud_name", name, "api_key", key, "api_secret", secret,
                "upload_prefix", uploadPrefix, "secure", true, "timeout", 20000));
    }

    public void upload(HangHoa product, MultipartFile file) {
        if (file.isEmpty()) throw new IllegalArgumentException("Vui lòng chọn ảnh có nội dung.");
        if (file.getSize() > 50L * 1024 * 1024) throw new IllegalArgumentException("Ảnh không được vượt quá 50 MB.");
        byte[] content;
        try {
            content = file.getBytes();
        } catch (IOException e) {
            throw new IllegalArgumentException("Không thể đọc tệp ảnh đã chọn.", e);
        }
        if (IMAGE_HEADERS.stream().noneMatch(header -> content.length > header.length
                && Arrays.equals(content, 0, header.length, header, 0, header.length))) {
            throw new IllegalArgumentException("Vui lòng chọn ảnh JPG, PNG hoặc GIF hợp lệ.");
        }
        if (cloudinary.config.cloudName.isBlank() || cloudinary.config.apiKey.isBlank() || cloudinary.config.apiSecret.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Chưa cấu hình Cloudinary để tải ảnh hàng hóa.");
        }
        String id = "quan-ly-kho/hang-hoa/" + UUID.randomUUID();
        // A timeout may occur after Cloudinary has already stored this unique public ID.
        deleteAfterCompletion(id, TransactionSynchronization.STATUS_ROLLED_BACK);
        try {
            Map<?, ?> result = cloudinary.uploader().upload(content, Map.of("public_id", id,
                    "overwrite", false, "allowed_formats", List.of("jpg", "png", "gif")));
            if (!(result.get("secure_url") instanceof String url) || !url.startsWith("https://")) {
                throw new IOException("Missing secure_url");
            }
            product.setHinhAnh(url);
            product.setCloudinaryPublicId(id);
        } catch (IOException | RuntimeException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Không thể tải ảnh lên Cloudinary. Vui lòng thử lại.", e);
        }
    }

    // Legacy image URLs have no public ID. Only delete assets created by this application.
    public void deleteAfterCommit(String id) {
        if (id != null) deleteAfterCompletion(id, TransactionSynchronization.STATUS_COMMITTED);
    }

    private void deleteAfterCompletion(String id, int when) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != when) return;
                try {
                    Object result = cloudinary.uploader().destroy(id, Map.of("invalidate", true)).get("result");
                    if (!"ok".equals(result) && !"not found".equals(result)) {
                        log.warn("Cloudinary chưa xác nhận xóa ảnh có public_id={}", id);
                    }
                } catch (IOException | RuntimeException e) {
                    log.warn("Không thể xóa ảnh Cloudinary có public_id={}", id);
                }
            }
        });
    }
}
