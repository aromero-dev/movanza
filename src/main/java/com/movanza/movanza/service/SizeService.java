package com.movanza.movanza.service;

import com.movanza.movanza.dto.SizeDto;
import com.movanza.movanza.exception.ResourceNotFoundException;
import com.movanza.movanza.model.Size;
import com.movanza.movanza.repository.SizeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@Transactional(readOnly = true)
public class SizeService {

    private final SizeRepository sizeRepository;

    public SizeService(SizeRepository sizeRepository) {
        this.sizeRepository = sizeRepository;
    }

    // Todos los talles (adultos e infantiles)
    public List<SizeDto> findAll() {
        return sizeRepository.findAll()
                .stream()
                .map(this::toDto)
                .toList();
    }

    // Solo los talles de adulto o solo los infantiles
    public List<SizeDto> findByIsKids(boolean isKids) {
        return sizeRepository.findByIsKids(isKids)
                .stream()
                .map(this::toDto)
                .toList();
    }

    // Uso interno: ProductService le pasa los ids que eligió el panel
    // y recibe las entidades. Si algún id no existe, tira 404.
    public Set<Size> findEntitiesByIds(Set<Long> ids) {
        List<Size> sizes = sizeRepository.findAllById(ids);

        if (sizes.size() != ids.size()) {
            throw new ResourceNotFoundException("Uno o más talles no existen");
        }

        return new HashSet<>(sizes);
    }

    private SizeDto toDto(Size size) {
        return new SizeDto(
                size.getId(),
                size.getName(),
                size.getIsKids()
        );
    }
}