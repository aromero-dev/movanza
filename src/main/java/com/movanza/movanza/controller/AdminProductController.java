package com.movanza.movanza.controller;

import com.movanza.movanza.dto.ProductDetailDto;
import com.movanza.movanza.dto.ProductPhotoDto;
import com.movanza.movanza.dto.ProductRequestDto;
import com.movanza.movanza.dto.ProductSummaryDto;
import com.movanza.movanza.service.ProductPhotoService;
import com.movanza.movanza.service.ProductService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminProductController {

    private final ProductService productService;
    private final ProductPhotoService productPhotoService;

    public AdminProductController(ProductService productService,
                                  ProductPhotoService productPhotoService) {
        this.productService = productService;
        this.productPhotoService = productPhotoService;
    }

    // ===== Productos =====

    @GetMapping("/products")
    public List<ProductSummaryDto> getAll() {
        return productService.findAllForAdmin();
    }

    @GetMapping("/products/{id}")
    public ProductDetailDto getById(@PathVariable Long id) {
        return productService.findByIdForAdmin(id);
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductDetailDto create(@Valid @RequestBody ProductRequestDto request) {
        return productService.create(request);
    }

    @PutMapping("/products/{id}")
    public ProductDetailDto update(@PathVariable Long id,
                                   @Valid @RequestBody ProductRequestDto request) {
        return productService.update(id, request);
    }

    @DeleteMapping("/products/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        productService.delete(id);
    }

    // ===== Fotos =====

    @PostMapping("/products/{id}/photos")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductPhotoDto uploadPhoto(@PathVariable Long id,
                                       @RequestParam("file") MultipartFile file) {
        return productPhotoService.upload(id, file);
    }

    @DeleteMapping("/photos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePhoto(@PathVariable Long id) {
        productPhotoService.delete(id);
    }

    @PutMapping("/photos/{id}/main")
    public ProductPhotoDto setMainPhoto(@PathVariable Long id) {
        return productPhotoService.setMain(id);
    }
}