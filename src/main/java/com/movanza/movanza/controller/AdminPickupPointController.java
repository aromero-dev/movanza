package com.movanza.movanza.controller;

import com.movanza.movanza.dto.PickupPointDto;
import com.movanza.movanza.dto.PickupPointRequestDto;
import com.movanza.movanza.service.PickupPointService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/pickup-points")
public class AdminPickupPointController {

    private final PickupPointService pickupPointService;

    public AdminPickupPointController(PickupPointService pickupPointService) {
        this.pickupPointService = pickupPointService;
    }

    @GetMapping
    public List<PickupPointDto> getAll() {
        return pickupPointService.findAll();
    }

    @GetMapping("/{id}")
    public PickupPointDto getById(@PathVariable Long id) {
        return pickupPointService.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PickupPointDto create(@Valid @RequestBody PickupPointRequestDto request) {
        return pickupPointService.create(request);
    }

    @PutMapping("/{id}")
    public PickupPointDto update(@PathVariable Long id,
                                 @Valid @RequestBody PickupPointRequestDto request) {
        return pickupPointService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        pickupPointService.delete(id);
    }
}