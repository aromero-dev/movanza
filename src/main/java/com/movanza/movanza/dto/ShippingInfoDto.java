package com.movanza.movanza.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ShippingInfoDto(
        @NotBlank(message = "El nombre es obligatorio") @Size(max = 50) String firstName,
        @NotBlank(message = "El apellido es obligatorio") @Size(max = 50) String lastName,
        @NotBlank(message = "El DNI es obligatorio")
        @Pattern(regexp = "\\d{7,8}", message = "El DNI debe tener 7 u 8 números, sin puntos")
        String dni,
        @NotBlank(message = "El teléfono es obligatorio") @Size(max = 20) String phone,
        @NotBlank(message = "El email es obligatorio") @Email(message = "El email no es válido") @Size(max = 100) String email,
        @NotBlank(message = "La calle es obligatoria") @Size(max = 100) String street,
        @NotBlank(message = "La altura es obligatoria") @Size(max = 10) String streetNumber,
        @Size(max = 10) String floor,
        @Size(max = 10) String apartment,
        @NotBlank(message = "La localidad es obligatoria") @Size(max = 100) String city,
        @NotBlank(message = "La provincia es obligatoria") @Size(max = 50) String province,
        @NotBlank(message = "El código postal es obligatorio") @Size(max = 10) String postalCode,
        String notes
) {
}