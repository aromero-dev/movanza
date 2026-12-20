package com.movanza.movanza.service;

import com.movanza.movanza.dto.PickupPointDto;
import com.movanza.movanza.dto.PickupPointRequestDto;
import com.movanza.movanza.exception.DuplicateResourceException;
import com.movanza.movanza.exception.ResourceInUseException;
import com.movanza.movanza.exception.ResourceNotFoundException;
import com.movanza.movanza.model.PickupPoint;
import com.movanza.movanza.repository.CustomerOrderRepository;
import com.movanza.movanza.repository.PickupPointRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class PickupPointService {

    private final PickupPointRepository pickupPointRepository;
    private final CustomerOrderRepository customerOrderRepository;

    public PickupPointService(PickupPointRepository pickupPointRepository,
                              CustomerOrderRepository customerOrderRepository) {
        this.pickupPointRepository = pickupPointRepository;
        this.customerOrderRepository = customerOrderRepository;
    }

    // Lista todos los puntos de retiro (checkout público y panel)
    public List<PickupPointDto> findAll() {
        return pickupPointRepository.findAll()
                .stream()
                .map(this::toDto)
                .toList();
    }

    // Detalle de un punto (para el formulario de edición del panel)
    public PickupPointDto findById(Long id) {
        return toDto(findEntityById(id));
    }

    // Crea un punto nuevo, sin nombres repetidos
    @Transactional
    public PickupPointDto create(PickupPointRequestDto request) {
        String name = request.name().trim();

        if (pickupPointRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Ya existe un punto de retiro con el nombre " + name);
        }

        PickupPoint pickupPoint = new PickupPoint();
        pickupPoint.setName(name);

        return toDto(pickupPointRepository.save(pickupPoint));
    }

    // Edita el nombre; no puede chocar con OTRO punto que ya tenga ese nombre
    @Transactional
    public PickupPointDto update(Long id, PickupPointRequestDto request) {
        PickupPoint pickupPoint = findEntityById(id);
        String name = request.name().trim();

        if (pickupPointRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new DuplicateResourceException("Ya existe un punto de retiro con el nombre " + name);
        }

        pickupPoint.setName(name);
        return toDto(pickupPointRepository.save(pickupPoint));
    }

    // Borra el punto solo si ningún pedido lo usa
    @Transactional
    public void delete(Long id) {
        PickupPoint pickupPoint = findEntityById(id);

        if (customerOrderRepository.existsByPickupPointId(id)) {
            throw new ResourceInUseException(
                    "No se puede borrar el punto de retiro porque tiene pedidos asociados");
        }

        pickupPointRepository.delete(pickupPoint);
    }

    // Uso interno: lo llama OrderService al crear un pedido con retiro
    public PickupPoint findEntityById(Long id) {
        return pickupPointRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No existe el punto de retiro con id " + id));
    }

    private PickupPointDto toDto(PickupPoint pickupPoint) {
        return new PickupPointDto(
                pickupPoint.getId(),
                pickupPoint.getName()
        );
    }
}