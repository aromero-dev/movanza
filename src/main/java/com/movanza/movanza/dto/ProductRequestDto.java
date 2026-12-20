package com.movanza.movanza.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.Set;

public record ProductRequestDto(
        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 150, message = "El nombre no puede superar los 150 caracteres")
        String name,

        String description,

        @NotNull(message = "El precio es obligatorio")
        @Positive(message = "El precio debe ser mayor a cero")
        BigDecimal price,

        @NotNull(message = "La categoría es obligatoria")
        Long categoryId,

        @NotEmpty(message = "Elegí al menos un color")
        Set<Long> colorIds,

        @NotEmpty(message = "Elegí al menos un talle")
        Set<Long> sizeIds
) {
}