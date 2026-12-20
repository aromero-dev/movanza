package com.movanza.movanza.dto;

import com.movanza.movanza.model.OrderStatus;

import java.math.BigDecimal;

public record OrderCreatedDto(
        Long id,
        BigDecimal total,
        OrderStatus status
) {
}