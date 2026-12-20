package com.movanza.movanza.dto;

import com.movanza.movanza.model.DeliveryType;
import com.movanza.movanza.model.OrderStatus;
import com.movanza.movanza.model.PaymentMethod;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record OrderSummaryDto(
        Long id,
        LocalDateTime createdAt,
        String customerName,
        DeliveryType deliveryType,
        PaymentMethod paymentMethod,
        OrderStatus status,
        BigDecimal total
) {
}