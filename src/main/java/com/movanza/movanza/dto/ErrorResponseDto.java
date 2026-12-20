package com.movanza.movanza.dto;

import java.time.LocalDateTime;
import java.util.Map;

public record ErrorResponseDto(
        int status,
        String message,
        Map<String, String> errors,
        LocalDateTime timestamp
) {
    public static ErrorResponseDto of(int status, String message, Map<String, String> errors) {
        return new ErrorResponseDto(status, message, errors, LocalDateTime.now());
    }
}