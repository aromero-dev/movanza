package com.movanza.movanza.repository;

import com.movanza.movanza.model.Size;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SizeRepository extends JpaRepository<Size, Long> {

    List<Size> findByIsKids(boolean isKids);
}