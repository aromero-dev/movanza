package com.movanza.movanza.service;

import com.movanza.movanza.dto.ProductPhotoDto;
import com.movanza.movanza.exception.InvalidDataException;
import com.movanza.movanza.exception.ResourceNotFoundException;
import com.movanza.movanza.model.Product;
import com.movanza.movanza.model.ProductPhoto;
import com.movanza.movanza.repository.ProductPhotoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.Comparator;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class ProductPhotoService {

    private static final int MAX_PHOTOS = 10;
    private static final long MAX_SIZE = 5 * 1024 * 1024; // 5 MB

    // Tipo de archivo permitido -> extensión con la que se guarda
    private static final Map<String, String> ALLOWED_TYPES = Map.of(
            "image/jpeg", "jpg",
            "image/png", "png",
            "image/webp", "webp"
    );

    private final ProductPhotoRepository productPhotoRepository;
    private final ProductService productService;
    private final FileStorageService fileStorageService;

    public ProductPhotoService(ProductPhotoRepository productPhotoRepository,
                               ProductService productService,
                               FileStorageService fileStorageService) {
        this.productPhotoRepository = productPhotoRepository;
        this.productService = productService;
        this.fileStorageService = fileStorageService;
    }

    @Transactional
    public ProductPhotoDto upload(Long productId, MultipartFile file) {
        Product product = productService.findEntityById(productId);

        if (file == null || file.isEmpty()) {
            throw new InvalidDataException("No se recibió ninguna imagen");
        }
        if (file.getSize() > MAX_SIZE) {
            throw new InvalidDataException("La imagen no puede superar los 5 MB");
        }
        String extension = ALLOWED_TYPES.get(file.getContentType());
        if (extension == null) {
            throw new InvalidDataException("Solo se permiten imágenes JPG, PNG o WEBP");
        }
        if (productPhotoRepository.countByProductId(productId) >= MAX_PHOTOS) {
            throw new InvalidDataException("El producto ya tiene " + MAX_PHOTOS + " fotos");
        }

        // Si el producto no tiene principal, la primera foto pasa a serlo
        boolean isMain = productPhotoRepository.findByProductIdAndIsMainTrue(productId).isEmpty();

        String fileName = fileStorageService.store(file, extension);

        ProductPhoto photo = new ProductPhoto(fileName, isMain, product);
        product.getPhotos().add(photo);
        productPhotoRepository.save(photo);

        return toDto(photo);
    }

    @Transactional
    public void delete(Long photoId) {
        ProductPhoto photo = findEntityById(photoId);
        Product product = photo.getProduct();
        boolean wasMain = photo.isMain();

        // orphanRemoval borra la fila al sacarla de la lista
        product.getPhotos().remove(photo);
        fileStorageService.delete(photo.getPath());

        // Si era la principal, la más vieja que quede pasa a ser principal
        if (wasMain) {
            product.getPhotos().stream()
                    .min(Comparator.comparing(ProductPhoto::getId))
                    .ifPresent(p -> p.setMain(true));
        }
    }

    @Transactional
    public ProductPhotoDto setMain(Long photoId) {
        ProductPhoto photo = findEntityById(photoId);

        // Una sola principal por producto
        for (ProductPhoto p : photo.getProduct().getPhotos()) {
            p.setMain(p.getId().equals(photoId));
        }

        return toDto(photo);
    }

    public ProductPhoto findEntityById(Long id) {
        return productPhotoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("No existe la foto con id " + id));
    }

    private ProductPhotoDto toDto(ProductPhoto photo) {
        return new ProductPhotoDto(photo.getId(), "/uploads/" + photo.getPath(), photo.isMain());
    }
}