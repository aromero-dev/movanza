package com.movanza.movanza.dto;

import com.movanza.movanza.model.DeliveryType;
import com.movanza.movanza.model.OrderStatus;
import com.movanza.movanza.model.PaymentMethod;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderDetailDto(
        Long id,
        LocalDateTime createdAt,
        OrderStatus status,
        DeliveryType deliveryType,
        PaymentMethod paymentMethod,
        BigDecimal total,
        String customerName,
        String customerPhone,
        String pickupPointName,
        List<OrderItemDto> items,
        ShippingInfoDto shippingInfo,
        String whatsappUrl
) {
}