package com.movanza.movanza.repository;

import com.movanza.movanza.model.Category;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Long> {
}