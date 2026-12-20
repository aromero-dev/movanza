package com.movanza.movanza.repository;

import com.movanza.movanza.model.ProductPhoto;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ProductPhotoRepository extends JpaRepository<ProductPhoto, Long> {

    long countByProductId(Long productId);

    Optional<ProductPhoto> findByProductIdAndIsMainTrue(Long productId);

    Optional<ProductPhoto> findFirstByProductIdOrderByIdAsc(Long productId);
}