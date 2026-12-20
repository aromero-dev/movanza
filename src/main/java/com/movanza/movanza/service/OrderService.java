package com.movanza.movanza.service;

import com.movanza.movanza.dto.OrderCreatedDto;
import com.movanza.movanza.dto.OrderDetailDto;
import com.movanza.movanza.dto.OrderItemDto;
import com.movanza.movanza.dto.OrderItemRequestDto;
import com.movanza.movanza.dto.OrderRequestDto;
import com.movanza.movanza.dto.OrderSummaryDto;
import com.movanza.movanza.dto.ShippingInfoDto;
import com.movanza.movanza.exception.InvalidDataException;
import com.movanza.movanza.exception.ResourceNotFoundException;
import com.movanza.movanza.model.Color;
import com.movanza.movanza.model.CustomerOrder;
import com.movanza.movanza.model.DeliveryType;
import com.movanza.movanza.model.OrderItem;
import com.movanza.movanza.model.OrderStatus;
import com.movanza.movanza.model.PaymentMethod;
import com.movanza.movanza.model.Product;
import com.movanza.movanza.model.ShippingInfo;
import com.movanza.movanza.model.Size;
import com.movanza.movanza.repository.CustomerOrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class OrderService {

    private static final BigDecimal CASH_DISCOUNT = new BigDecimal("0.95");
    private static final List<OrderStatus> HISTORY_STATUSES =
            List.of(OrderStatus.DELIVERED, OrderStatus.CANCELLED);

    private final CustomerOrderRepository customerOrderRepository;
    private final ProductService productService;
    private final PickupPointService pickupPointService;
    private final WhatsAppMessageService whatsAppMessageService;

    public OrderService(CustomerOrderRepository customerOrderRepository,
                        ProductService productService,
                        PickupPointService pickupPointService,
                        WhatsAppMessageService whatsAppMessageService) {
        this.customerOrderRepository = customerOrderRepository;
        this.productService = productService;
        this.pickupPointService = pickupPointService;
        this.whatsAppMessageService = whatsAppMessageService;
    }

    // ===== Checkout (público) =====

    @Transactional
    public OrderCreatedDto create(OrderRequestDto request) {
        validateDeliveryAndPayment(request);

        CustomerOrder order = new CustomerOrder();
        order.setCreatedAt(LocalDateTime.now());
        order.setDeliveryType(request.deliveryType());
        order.setPaymentMethod(request.paymentMethod());
        order.setCustomerName(request.customerName().trim());
        order.setCustomerPhone(request.customerPhone().trim());
        order.setStatus(initialStatus(request.deliveryType(), request.paymentMethod()));

        if (request.deliveryType() == DeliveryType.PICKUP) {
            order.setPickupPoint(pickupPointService.findEntityById(request.pickupPointId()));
        } else {
            order.setShippingInfo(toShippingInfo(request.shippingInfo()));
        }

        BigDecimal subtotal = BigDecimal.ZERO;
        for (OrderItemRequestDto itemRequest : request.items()) {
            OrderItem item = buildItem(itemRequest);
            order.addItem(item);
            subtotal = subtotal.add(item.getSubtotal());
        }

        order.setTotal(calculateTotal(subtotal, request.paymentMethod()));

        CustomerOrder saved = customerOrderRepository.save(order);
        return new OrderCreatedDto(saved.getId(), saved.getTotal(), saved.getStatus());
    }

    // ===== Panel =====

    // Todos los pedidos, el más nuevo primero
    public List<OrderSummaryDto> findAll() {
        return customerOrderRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toSummaryDto)
                .toList();
    }

    // Filtro por un estado
    public List<OrderSummaryDto> findByStatus(OrderStatus status) {
        return customerOrderRepository.findByStatusOrderByCreatedAtDesc(status)
                .stream()
                .map(this::toSummaryDto)
                .toList();
    }

    // Historial: entregados y cancelados
    public List<OrderSummaryDto> findHistory() {
        return customerOrderRepository.findByStatusInOrderByCreatedAtDesc(HISTORY_STATUSES)
                .stream()
                .map(this::toSummaryDto)
                .toList();
    }

    public OrderDetailDto findById(Long id) {
        return toDetailDto(findEntityById(id));
    }

    // Cambio de estado libre (cualquier estado a cualquier estado)
    @Transactional
    public OrderDetailDto updateStatus(Long id, OrderStatus newStatus) {
        CustomerOrder order = findEntityById(id);
        order.setStatus(newStatus);
        return toDetailDto(customerOrderRepository.save(order));
    }

    // ===== Métodos privados =====

    private CustomerOrder findEntityById(Long id) {
        return customerOrderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("No existe el pedido con id " + id));
    }

    // Reglas de entrega y pago
    private void validateDeliveryAndPayment(OrderRequestDto request) {
        if (request.deliveryType() == DeliveryType.PICKUP) {
            if (request.pickupPointId() == null) {
                throw new InvalidDataException("Elegí un punto de retiro");
            }
        } else {
            if (request.paymentMethod() != PaymentMethod.TRANSFER) {
                throw new InvalidDataException("El envío a domicilio solo se paga por transferencia");
            }
            if (request.shippingInfo() == null) {
                throw new InvalidDataException("Completá los datos de envío");
            }
        }
    }

    // Estado inicial según lo que decidimos en el diseño
    private OrderStatus initialStatus(DeliveryType deliveryType, PaymentMethod paymentMethod) {
        if (deliveryType == DeliveryType.SHIPPING) {
            return OrderStatus.PENDING_QUOTE;
        }
        if (paymentMethod == PaymentMethod.TRANSFER) {
            return OrderStatus.PENDING_PAYMENT;
        }
        return OrderStatus.IN_PRODUCTION;
    }

    // Arma un ítem validando producto, color y talle. El precio sale de la base, nunca del front.
    private OrderItem buildItem(OrderItemRequestDto request) {
        Product product = productService.findEntityById(request.productId());

        if (!product.getActive()) {
            throw new InvalidDataException("El producto " + product.getName() + " ya no está disponible");
        }

        Color color = product.getColors().stream()
                .filter(c -> c.getId().equals(request.colorId()))
                .findFirst()
                .orElseThrow(() -> new InvalidDataException(
                        "El color elegido no está disponible para " + product.getName()));

        Size size = product.getSizes().stream()
                .filter(s -> s.getId().equals(request.sizeId()))
                .findFirst()
                .orElseThrow(() -> new InvalidDataException(
                        "El talle elegido no está disponible para " + product.getName()));

        OrderItem item = new OrderItem();
        item.setProduct(product);
        item.setColor(color);
        item.setSize(size);
        item.setQuantity(request.quantity());
        item.setUnitPrice(product.getPrice());
        return item;
    }

    // Efectivo: 5% off redondeado a pesos enteros. Transferencia: precio de lista.
    private BigDecimal calculateTotal(BigDecimal subtotal, PaymentMethod paymentMethod) {
        if (paymentMethod == PaymentMethod.CASH) {
            return subtotal.multiply(CASH_DISCOUNT).setScale(0, RoundingMode.HALF_UP);
        }
        return subtotal;
    }

    private ShippingInfo toShippingInfo(ShippingInfoDto dto) {
        ShippingInfo s = new ShippingInfo();
        s.setFirstName(dto.firstName().trim());
        s.setLastName(dto.lastName().trim());
        s.setDni(dto.dni());
        s.setPhone(dto.phone().trim());
        s.setEmail(dto.email().trim());
        s.setStreet(dto.street().trim());
        s.setStreetNumber(dto.streetNumber().trim());
        s.setFloor(dto.floor());
        s.setApartment(dto.apartment());
        s.setCity(dto.city().trim());
        s.setProvince(dto.province().trim());
        s.setPostalCode(dto.postalCode().trim());
        s.setNotes(dto.notes());
        return s;
    }

    private ShippingInfoDto toShippingInfoDto(ShippingInfo s) {
        if (s == null) {
            return null;
        }
        return new ShippingInfoDto(
                s.getFirstName(), s.getLastName(), s.getDni(), s.getPhone(), s.getEmail(),
                s.getStreet(), s.getStreetNumber(), s.getFloor(), s.getApartment(),
                s.getCity(), s.getProvince(), s.getPostalCode(), s.getNotes()
        );
    }

    private OrderSummaryDto toSummaryDto(CustomerOrder order) {
        return new OrderSummaryDto(
                order.getId(),
                order.getCreatedAt(),
                order.getCustomerName(),
                order.getDeliveryType(),
                order.getPaymentMethod(),
                order.getStatus(),
                order.getTotal()
        );
    }

    private OrderItemDto toItemDto(OrderItem item) {
        return new OrderItemDto(
                item.getProduct().getId(),
                item.getProduct().getName(),
                item.getColor().getName(),
                item.getSize().getName(),
                item.getQuantity(),
                item.getUnitPrice(),
                item.getSubtotal()
        );
    }

    private OrderDetailDto toDetailDto(CustomerOrder order) {
        String pickupPointName = order.getPickupPoint() != null
                ? order.getPickupPoint().getName()
                : null;

        return new OrderDetailDto(
                order.getId(),
                order.getCreatedAt(),
                order.getStatus(),
                order.getDeliveryType(),
                order.getPaymentMethod(),
                order.getTotal(),
                order.getCustomerName(),
                order.getCustomerPhone(),
                pickupPointName,
                order.getItems().stream().map(this::toItemDto).toList(),
                toShippingInfoDto(order.getShippingInfo()),
                whatsAppMessageService.buildLink(order)
        );
    }
}