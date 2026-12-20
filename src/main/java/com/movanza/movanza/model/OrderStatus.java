package com.movanza.movanza.model;

public enum OrderStatus {
    PENDING_QUOTE,      // pendiente de cotización (solo envíos)
    PENDING_PAYMENT,    // pendiente de pago
    PAYMENT_CONFIRMED,  // pago confirmado
    IN_PRODUCTION,      // en confección
    READY_FOR_PICKUP,   // listo para retirar
    SHIPPED,            // enviado
    DELIVERED,          // entregado
    CANCELLED           // cancelado
}
