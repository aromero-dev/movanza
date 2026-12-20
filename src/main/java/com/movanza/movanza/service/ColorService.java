package com.movanza.movanza.service;

import com.movanza.movanza.dto.ColorDto;
import com.movanza.movanza.dto.ColorRequestDto;
import com.movanza.movanza.exception.DuplicateResourceException;
import com.movanza.movanza.exception.ResourceNotFoundException;
import com.movanza.movanza.model.Color;
import com.movanza.movanza.repository.ColorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@Transactional(readOnly = true)
public class ColorService {

    private final ColorRepository colorRepository;

    public ColorService(ColorRepository colorRepository) {
        this.colorRepository = colorRepository;
    }

    // Lista todos los colores (para el formulario de producto del panel)
    public List<ColorDto> findAll() {
        return colorRepository.findAll()
                .stream()
                .map(this::toDto)
                .toList();
    }

    // Crea un color nuevo, sin permitir nombres repetidos
    @Transactional
    public ColorDto create(ColorRequestDto request) {
        String name = request.name().trim();

        if (colorRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Ya existe un color con el nombre " + name);
        }

        Color color = new Color();
        color.setName(name);
        color.setHexCode(request.hexCode().toUpperCase());

        Color saved = colorRepository.save(color);
        return toDto(saved);
    }

    private ColorDto toDto(Color color) {
        return new ColorDto(
                color.getId(),
                color.getName(),
                color.getHexCode()
        );
    }

    // Uso interno: lo llama ProductService con los ids que eligió el panel
    public Set<Color> findEntitiesByIds(Set<Long> ids) {
        List<Color> colors = colorRepository.findAllById(ids);

        if (colors.size() != ids.size()) {
            throw new ResourceNotFoundException("Uno o más colores no existen");
        }

        return new HashSet<>(colors);
    }
}