package com.movanza.movanza.dto;

import java.math.BigDecimal;

public record OrderItemDto(
        Long productId,
        String productName,
        String colorName,
        String sizeName,
        int quantity,
        BigDecimal unitPrice,
        BigDecimal subtotal
) {
}