package com.movanza.movanza.controller;

import com.movanza.movanza.dto.CategoryDto;
import com.movanza.movanza.dto.PickupPointDto;
import com.movanza.movanza.dto.ProductDetailDto;
import com.movanza.movanza.dto.ProductSummaryDto;
import com.movanza.movanza.service.CategoryService;
import com.movanza.movanza.service.PickupPointService;
import com.movanza.movanza.service.ProductService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class CatalogController {

    private final CategoryService categoryService;
    private final ProductService productService;
    private final PickupPointService pickupPointService;

    public CatalogController(CategoryService categoryService,
                             ProductService productService,
                             PickupPointService pickupPointService) {
        this.categoryService = categoryService;
        this.productService = productService;
        this.pickupPointService = pickupPointService;
    }

    @GetMapping("/categories")
    public List<CategoryDto> getCategories() {
        return categoryService.findAll();
    }

    @GetMapping("/categories/{id}/products")
    public List<ProductSummaryDto> getProductsByCategory(@PathVariable Long id) {
        return productService.findActiveByCategory(id);
    }

    @GetMapping("/products/{id}")
    public ProductDetailDto getProduct(@PathVariable Long id) {
        return productService.findActiveById(id);
    }

    @GetMapping("/pickup-points")
    public List<PickupPointDto> getPickupPoints() {
        return pickupPointService.findAll();
    }
}