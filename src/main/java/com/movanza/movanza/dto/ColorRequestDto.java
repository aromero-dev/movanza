package com.movanza.movanza.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record ColorRequestDto(
        @NotBlank(message = "El nombre es obligatorio")
        String name,

        @NotBlank(message = "El código de color es obligatorio")
        @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "El código de color debe tener el formato #RRGGBB")
        String hexCode
) {
}