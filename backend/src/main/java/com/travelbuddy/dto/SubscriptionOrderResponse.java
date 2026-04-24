package com.travelbuddy.dto;

import lombok.*;
import java.math.BigDecimal;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class SubscriptionOrderResponse {
    private String orderId;          // Razorpay order ID
    private String keyId;            // Razorpay public key (sent to frontend)
    private BigDecimal amountInr;
    private String currency;         // "INR"
    private String plan;
    private String userEmail;
}
