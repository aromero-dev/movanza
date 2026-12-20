package com.movanza.movanza.service;

import com.movanza.movanza.dto.CategoryDto;
import com.movanza.movanza.dto.ColorDto;
import com.movanza.movanza.dto.ProductDetailDto;
import com.movanza.movanza.dto.ProductPhotoDto;
import com.movanza.movanza.dto.ProductRequestDto;
import com.movanza.movanza.dto.ProductSummaryDto;
import com.movanza.movanza.dto.SizeDto;
import com.movanza.movanza.exception.InvalidDataException;
import com.movanza.movanza.exception.ResourceNotFoundException;
import com.movanza.movanza.model.Category;
import com.movanza.movanza.model.Color;
import com.movanza.movanza.model.Product;
import com.movanza.movanza.model.ProductPhoto;
import com.movanza.movanza.model.Size;
import com.movanza.movanza.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Set;

@Service
@Transactional(readOnly = true)
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryService categoryService;
    private final ColorService colorService;
    private final SizeService sizeService;

    public ProductService(ProductRepository productRepository,
                          CategoryService categoryService,
                          ColorService colorService,
                          SizeService sizeService) {
        this.productRepository = productRepository;
        this.categoryService = categoryService;
        this.colorService = colorService;
        this.sizeService = sizeService;
    }

    // ===== Tienda (público): solo productos activos =====

    public List<ProductSummaryDto> findAllActive() {
        return productRepository.findByActiveTrue()
                .stream()
                .map(this::toSummaryDto)
                .toList();
    }

    public List<ProductSummaryDto> findActiveByCategory(Long categoryId) {
        return productRepository.findByCategoryIdAndActiveTrue(categoryId)
                .stream()
                .map(this::toSummaryDto)
                .toList();
    }

    public ProductDetailDto findActiveById(Long id) {
        Product product = productRepository.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("No existe el producto con id " + id));
        return toDetailDto(product);
    }

    // ===== Panel: ve todos, también los ocultos =====

    public List<ProductSummaryDto> findAllForAdmin() {
        return productRepository.findAll()
                .stream()
                .map(this::toSummaryDto)
                .toList();
    }

    public ProductDetailDto findByIdForAdmin(Long id) {
        return toDetailDto(findEntityById(id));
    }

    @Transactional
    public ProductDetailDto create(ProductRequestDto request) {
        Product product = new Product();
        product.setActive(true);
        applyRequest(product, request);
        return toDetailDto(productRepository.save(product));
    }

    @Transactional
    public ProductDetailDto update(Long id, ProductRequestDto request) {
        Product product = findEntityById(id);
        applyRequest(product, request);
        return toDetailDto(productRepository.save(product));
    }

    // Borrar = ocultar (los pedidos viejos siguen apuntando al producto)
    @Transactional
    public void delete(Long id) {
        Product product = findEntityById(id);
        product.setActive(false);
        productRepository.save(product);
    }

    // Uso interno: lo usan ProductPhotoService y OrderService
    public Product findEntityById(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("No existe el producto con id " + id));
    }

    // ===== Métodos privados =====

    // Copia los datos del request al producto, validando talles vs categoría
    private void applyRequest(Product product, ProductRequestDto request) {
        Category category = categoryService.findEntityById(request.categoryId());
        Set<Color> colors = colorService.findEntitiesByIds(request.colorIds());
        Set<Size> sizes = sizeService.findEntitiesByIds(request.sizeIds());

        boolean categoryIsKids = category.getIsKids();
        for (Size size : sizes) {
            if (size.getIsKids() != categoryIsKids) {
                throw new InvalidDataException(categoryIsKids
                        ? "Un producto infantil solo puede tener talles infantiles"
                        : "Un producto de adulto no puede tener talles infantiles");
            }
        }

        product.setName(request.name().trim());
        product.setDescription(request.description());
        product.setPrice(request.price());
        product.setCategory(category);
        product.setColors(colors);
        product.setSizes(sizes);
    }

    private ProductSummaryDto toSummaryDto(Product product) {
        return new ProductSummaryDto(
                product.getId(),
                product.getName(),
                product.getPrice(),
                product.getCategory().getId(),
                findMainPhotoUrl(product),
                product.getActive()
        );
    }

    private ProductDetailDto toDetailDto(Product product) {
        Category category = product.getCategory();

        CategoryDto categoryDto = new CategoryDto(
                category.getId(), category.getName(), category.getIsKids());

        List<ColorDto> colors = product.getColors().stream()
                .sorted(Comparator.comparing(Color::getName))
                .map(c -> new ColorDto(c.getId(), c.getName(), c.getHexCode()))
                .toList();

        List<SizeDto> sizes = product.getSizes().stream()
                .sorted(Comparator.comparing(Size::getId))
                .map(s -> new SizeDto(s.getId(), s.getName(), s.getIsKids()))
                .toList();

        List<ProductPhotoDto> photos = product.getPhotos().stream()
                .map(p -> new ProductPhotoDto(p.getId(), toUrl(p), p.getisMain()))
                .toList();

        return new ProductDetailDto(
                product.getId(),
                product.getName(),
                product.getDescription(),
                product.getPrice(),
                product.getActive(),
                categoryDto,
                colors,
                sizes,
                photos
        );
    }

    // La principal; si no hay marcada, la primera; si no hay fotos, null
    private String findMainPhotoUrl(Product product) {
        List<ProductPhoto> photos = product.getPhotos();
        if (photos == null || photos.isEmpty()) {
            return null;
        }
        return photos.stream()
                .filter(ProductPhoto::getisMain)
                .findFirst()
                .map(this::toUrl)
                .orElse(toUrl(photos.get(0)));
    }

    private String toUrl(ProductPhoto photo) {
        return "/uploads/" + photo.getPath();
    }
}