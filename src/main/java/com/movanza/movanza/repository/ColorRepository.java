package com.movanza.movanza.repository;

import com.movanza.movanza.model.Color;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ColorRepository extends JpaRepository<Color, Long> {

    boolean existsByNameIgnoreCase(String name);
}