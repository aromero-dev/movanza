package com.movanza.movanza.controller;

import com.movanza.movanza.dto.OrderDetailDto;
import com.movanza.movanza.dto.OrderStatusUpdateDto;
import com.movanza.movanza.dto.OrderSummaryDto;
import com.movanza.movanza.model.OrderStatus;
import com.movanza.movanza.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/orders")
public class AdminOrderController {

    private final OrderService orderService;

    public AdminOrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping
    public List<OrderSummaryDto> getAll(@RequestParam(required = false) OrderStatus status) {
        if (status == null) {
            return orderService.findAll();
        }
        return orderService.findByStatus(status);
    }

    @GetMapping("/history")
    public List<OrderSummaryDto> getHistory() {
        return orderService.findHistory();
    }

    @GetMapping("/{id}")
    public OrderDetailDto getById(@PathVariable Long id) {
        return orderService.findById(id);
    }

    @PutMapping("/{id}/status")
    public OrderDetailDto updateStatus(@PathVariable Long id,
                                       @Valid @RequestBody OrderStatusUpdateDto request) {
        return orderService.updateStatus(id, request.status());
    }
}