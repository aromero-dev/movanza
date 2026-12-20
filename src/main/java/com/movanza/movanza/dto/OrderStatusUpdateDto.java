package com.movanza.movanza.dto;

import com.movanza.movanza.model.OrderStatus;
import jakarta.validation.constraints.NotNull;

public record OrderStatusUpdateDto(
        @NotNull(message = "El estado es obligatorio") OrderStatus status
) {
}