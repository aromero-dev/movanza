package com.movanza.movanza.dto;

public record ProductPhotoDto(
        Long id,
        String url,
        boolean isMain
) {
}