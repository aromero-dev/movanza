package com.movanza.movanza.service;

import com.movanza.movanza.model.CustomerOrder;
import com.movanza.movanza.model.DeliveryType;
import com.movanza.movanza.model.OrderItem;
import com.movanza.movanza.model.PaymentMethod;
import com.movanza.movanza.model.ShippingInfo;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.util.Locale;

@Service
public class WhatsAppMessageService {

    private final String transferAlias;

    public WhatsAppMessageService(@Value("${movanza.transfer-alias}") String transferAlias) {
        this.transferAlias = transferAlias;
    }

    // Link que abre WhatsApp con el chat del cliente y el mensaje ya escrito
    public String buildLink(CustomerOrder order) {
        String phone = normalizePhone(order.getCustomerPhone());
        String text = URLEncoder.encode(buildMessage(order), StandardCharsets.UTF_8)
                .replace("+", "%20");
        return "https://wa.me/" + phone + "?text=" + text;
    }

    // Arma el texto del mensaje según la forma de entrega y de pago
    public String buildMessage(CustomerOrder order) {
        StringBuilder sb = new StringBuilder();
        sb.append("¡Hola ").append(order.getCustomerName()).append("! Gracias por tu compra en Movanza.\n\n");
        sb.append("Pedido #").append(order.getId()).append("\n");

        for (OrderItem item : order.getItems()) {
            sb.append("- ").append(item.getQuantity()).append(" x ")
                    .append(item.getProduct().getName())
                    .append(" (").append(item.getColor().getName())
                    .append(", talle ").append(item.getSize().getName()).append("): ")
                    .append(formatMoney(item.getSubtotal())).append("\n");
        }

        sb.append("\nTotal: ").append(formatMoney(order.getTotal())).append("\n\n");

        if (order.getDeliveryType() == DeliveryType.PICKUP) {
            sb.append("Retirás en: ").append(order.getPickupPoint().getName()).append("\n");
            if (order.getPaymentMethod() == PaymentMethod.CASH) {
                sb.append("Pagás en efectivo al retirar (ya tiene aplicado el 5% de descuento). ")
                        .append("Te avisamos cuando esté listo.");
            } else {
                sb.append("Para confirmar el pedido, transferí ").append(formatMoney(order.getTotal()))
                        .append(" al alias ").append(transferAlias)
                        .append(" y mandanos el comprobante por acá.");
            }
        } else {
            ShippingInfo s = order.getShippingInfo();
            sb.append("Envío a: ").append(s.getStreet()).append(" ").append(s.getStreetNumber())
                    .append(", ").append(s.getCity()).append(", ").append(s.getProvince())
                    .append(" (CP ").append(s.getPostalCode()).append(")\n");
            sb.append("En breve te pasamos el costo del envío por Andreani y el alias para transferir el total.");
        }

        return sb.toString();
    }

    // Deja el teléfono en formato internacional argentino para wa.me: 549 + área + número
    private String normalizePhone(String phone) {
        String digits = phone.replaceAll("\\D", "");
        if (digits.startsWith("00")) {
            digits = digits.substring(2);
        }
        if (digits.startsWith("549")) {
            return digits;
        }
        if (digits.startsWith("54")) {
            return "549" + digits.substring(2);
        }
        if (digits.startsWith("0")) {
            digits = digits.substring(1);
        }
        return "549" + digits;
    }

    private String formatMoney(BigDecimal amount) {
        NumberFormat format = NumberFormat.getNumberInstance(Locale.of("es", "AR"));
        format.setMaximumFractionDigits(2);
        return "$" + format.format(amount);
    }
}