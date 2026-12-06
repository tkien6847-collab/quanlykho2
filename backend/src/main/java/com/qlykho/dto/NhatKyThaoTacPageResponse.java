package com.qlykho.dto;

import com.qlykho.entity.NhatKyThaoTac;

import java.util.List;

public record NhatKyThaoTacPageResponse(
        List<NhatKyThaoTac> content,
        int page,
        int size,
        long totalElements,
        int totalPages
) {
}
