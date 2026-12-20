package com.movanza.movanza.dto;

import com.movanza.movanza.model.DeliveryType;
import com.movanza.movanza.model.PaymentMethod;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record OrderRequestDto(
        @NotBlank(message = "El nombre es obligatorio") @Size(max = 100) String customerName,
        @NotBlank(message = "El teléfono es obligatorio") @Size(max = 20) String customerPhone,
        @NotNull(message = "Elegí cómo recibís el pedido") DeliveryType deliveryType,
        @NotNull(message = "Elegí cómo pagás") PaymentMethod paymentMethod,
        Long pickupPointId,
        @NotEmpty(message = "El carrito está vacío") List<@Valid OrderItemRequestDto> items,
        @Valid ShippingInfoDto shippingInfo
) {
}