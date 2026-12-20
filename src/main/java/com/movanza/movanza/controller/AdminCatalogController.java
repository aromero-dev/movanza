package com.movanza.movanza.controller;

import com.movanza.movanza.dto.ColorDto;
import com.movanza.movanza.dto.ColorRequestDto;
import com.movanza.movanza.dto.SizeDto;
import com.movanza.movanza.service.ColorService;
import com.movanza.movanza.service.SizeService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminCatalogController {

    private final ColorService colorService;
    private final SizeService sizeService;

    public AdminCatalogController(ColorService colorService, SizeService sizeService) {
        this.colorService = colorService;
        this.sizeService = sizeService;
    }

    @GetMapping("/colors")
    public List<ColorDto> getColors() {
        return colorService.findAll();
    }

    @PostMapping("/colors")
    @ResponseStatus(HttpStatus.CREATED)
    public ColorDto createColor(@Valid @RequestBody ColorRequestDto request) {
        return colorService.create(request);
    }

    @GetMapping("/sizes")
    public List<SizeDto> getSizes(@RequestParam(required = false) Boolean kids) {
        if (kids == null) {
            return sizeService.findAll();
        }
        return sizeService.findByIsKids(kids);
    }
}