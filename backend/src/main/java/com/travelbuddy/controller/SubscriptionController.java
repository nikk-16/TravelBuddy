package com.travelbuddy.controller;

import com.travelbuddy.dto.*;
import com.travelbuddy.service.SubscriptionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/subscriptions")
@RequiredArgsConstructor
public class SubscriptionController {

    private final SubscriptionService subscriptionService;

    @PostMapping("/order")
    public ResponseEntity<SubscriptionOrderResponse> createOrder(
            @Valid @RequestBody SubscriptionOrderRequest req,
            Authentication auth) {
        return ResponseEntity.ok(subscriptionService.createOrder(auth.getName(), req));
    }

    @PostMapping("/verify")
    public ResponseEntity<Void> verifyPayment(
            @Valid @RequestBody PaymentVerificationRequest req,
            Authentication auth) {
        subscriptionService.verifyAndActivate(auth.getName(), req);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/status")
    public ResponseEntity<SubscriptionStatusDto> getStatus(Authentication auth) {
        return ResponseEntity.ok(subscriptionService.getStatus(auth.getName()));
    }
}
