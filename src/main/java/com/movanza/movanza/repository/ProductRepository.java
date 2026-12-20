package com.movanza.movanza.repository;
import com.movanza.movanza.model.Product;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    List<Product> findByCategoryIdAndActiveTrue(Long categoryId);
    List<Product> findByActiveTrue();
    Optional<Product> findByIdAndActiveTrue(Long id);
}