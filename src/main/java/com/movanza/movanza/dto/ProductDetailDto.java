package com.movanza.movanza.dto;

import java.math.BigDecimal;
import java.util.List;

public record ProductDetailDto(
        Long id,
        String name,
        String description,
        BigDecimal price,
        boolean active,
        CategoryDto category,
        List<ColorDto> colors,
        List<SizeDto> sizes,
        List<ProductPhotoDto> photos
) {
}