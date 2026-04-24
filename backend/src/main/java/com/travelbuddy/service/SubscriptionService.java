package com.travelbuddy.service;

import com.travelbuddy.domain.Subscription;
import com.travelbuddy.domain.User;
import com.travelbuddy.dto.*;
import com.travelbuddy.exception.AccessDeniedException;
import com.travelbuddy.repository.SubscriptionRepository;
import com.travelbuddy.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;

@Service
@RequiredArgsConstructor
@Slf4j
public class SubscriptionService {

    private final SubscriptionRepository subscriptionRepository;
    private final UserRepository userRepository;

    @Value("${razorpay.key-id}") private String razorpayKeyId;
    @Value("${razorpay.key-secret}") private String razorpayKeySecret;
    @Value("${subscription.monthly-price-inr}") private int monthlyPricePaise;
    @Value("${subscription.yearly-price-inr}") private int yearlyPricePaise;

    @Transactional
    public SubscriptionOrderResponse createOrder(String userEmail, SubscriptionOrderRequest req) {
        User user = userRepository.findByEmail(userEmail)
            .orElseThrow(() -> new RuntimeException("User not found"));

        int amountPaise = "MONTHLY".equals(req.getPlan()) ? monthlyPricePaise : yearlyPricePaise;
        BigDecimal amountInr = BigDecimal.valueOf(amountPaise).movePointLeft(2);

        // Create Razorpay order via REST API
        String orderId = createRazorpayOrder(amountPaise, user.getEmail());

        Subscription sub = Subscription.builder()
            .user(user)
            .plan(req.getPlan())
            .status("PENDING")
            .amountInr(amountInr)
            .razorpayOrderId(orderId)
            .build();
        subscriptionRepository.save(sub);

        return SubscriptionOrderResponse.builder()
            .orderId(orderId)
            .keyId(razorpayKeyId)
            .amountInr(amountInr)
            .currency("INR")
            .plan(req.getPlan())
            .userEmail(user.getEmail())
            .build();
    }

    @Transactional
    public void verifyAndActivate(String userEmail, PaymentVerificationRequest req) {
        // Verify Razorpay signature
        verifySignature(req.getRazorpayOrderId(), req.getRazorpayPaymentId(), req.getRazorpaySignature());

        User user = userRepository.findByEmail(userEmail)
            .orElseThrow(() -> new RuntimeException("User not found"));

        Subscription sub = subscriptionRepository.findByRazorpayOrderId(req.getRazorpayOrderId())
            .orElseThrow(() -> new RuntimeException("Order not found"));

        Instant now = Instant.now();
        Instant expiry = "MONTHLY".equals(req.getPlan())
            ? now.plus(30, ChronoUnit.DAYS)
            : now.plus(365, ChronoUnit.DAYS);

        sub.setStatus("ACTIVE");
        sub.setRazorpayPaymentId(req.getRazorpayPaymentId());
        sub.setStartDate(now);
        sub.setEndDate(expiry);
        subscriptionRepository.save(sub);

        user.setSubscriptionTier("PAID");
        user.setSubscriptionStatus("ACTIVE");
        user.setSubscriptionExpiry(expiry);
        userRepository.save(user);

        log.info("Subscription activated for user {} plan {} expiry {}", userEmail, req.getPlan(), expiry);
    }

    public SubscriptionStatusDto getStatus(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
            .orElseThrow(() -> new RuntimeException("User not found"));

        boolean active = user.isPaid();
        String plan = subscriptionRepository
            .findTopByUserIdAndStatusOrderByCreatedAtDesc(user.getId(), "ACTIVE")
            .map(Subscription::getPlan)
            .orElse(null);

        return SubscriptionStatusDto.builder()
            .tier(user.getSubscriptionTier())
            .status(user.getSubscriptionStatus())
            .expiry(user.getSubscriptionExpiry())
            .active(active)
            .plan(plan)
            .nextRenewal(active ? user.getSubscriptionExpiry() : null)
            .build();
    }

    public void requirePaidAccess(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
            .orElseThrow(() -> new RuntimeException("User not found"));
        if (!user.isPaid()) {
            throw new AccessDeniedException("This feature requires a paid subscription");
        }
    }

    private String createRazorpayOrder(int amountPaise, String receipt) {
        try {
            String body = String.format(
                "{\"amount\":%d,\"currency\":\"INR\",\"receipt\":\"%s\"}",
                amountPaise, receipt.replace("@", "_")
            );
            String credentials = Base64.getEncoder().encodeToString(
                (razorpayKeyId + ":" + razorpayKeySecret).getBytes(StandardCharsets.UTF_8)
            );
            HttpClient client = HttpClient.newHttpClient();
            HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("https://api.razorpay.com/v1/orders"))
                .header("Authorization", "Basic " + credentials)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                log.error("Razorpay order creation failed: {}", response.body());
                throw new RuntimeException("Payment gateway error");
            }
            // Extract id from response JSON (basic parsing without extra libs)
            String respBody = response.body();
            int idStart = respBody.indexOf("\"id\":\"") + 6;
            int idEnd = respBody.indexOf("\"", idStart);
            return respBody.substring(idStart, idEnd);
        } catch (Exception e) {
            log.error("Failed to create Razorpay order", e);
            throw new RuntimeException("Failed to create payment order: " + e.getMessage());
        }
    }

    private void verifySignature(String orderId, String paymentId, String signature) {
        try {
            String payload = orderId + "|" + paymentId;
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(razorpayKeySecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] hash = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            String expected = HexFormat.of().formatHex(hash);
            if (!expected.equals(signature)) {
                throw new AccessDeniedException("Invalid payment signature");
            }
        } catch (NoSuchAlgorithmException | InvalidKeyException e) {
            throw new RuntimeException("Signature verification error", e);
        }
    }
}
