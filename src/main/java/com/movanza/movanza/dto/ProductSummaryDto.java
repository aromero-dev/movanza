package com.movanza.movanza.dto;

import java.math.BigDecimal;

public record ProductSummaryDto(
        Long id,
        String name,
        BigDecimal price,
        Long categoryId,
        String mainPhotoUrl,
        boolean active
) {
}