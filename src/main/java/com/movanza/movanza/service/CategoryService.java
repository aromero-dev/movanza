package com.movanza.movanza.service;

import com.movanza.movanza.dto.CategoryDto;
import com.movanza.movanza.exception.ResourceNotFoundException;
import com.movanza.movanza.model.Category;
import com.movanza.movanza.repository.CategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    // Lista todas las categorías para el catálogo público
    public List<CategoryDto> findAll() {
        return categoryRepository.findAll()
                .stream()
                .map(this::toDto)
                .toList();
    }

    // Uso interno: lo llama ProductService al crear o editar un producto
    public Category findEntityById(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No existe la categoría con id " + id));
    }

    private CategoryDto toDto(Category category) {
        return new CategoryDto(
                category.getId(),
                category.getName(),
                category.getIsKids()
        );
    }
}