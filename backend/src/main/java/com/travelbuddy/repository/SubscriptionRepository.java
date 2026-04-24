package com.travelbuddy.repository;

import com.travelbuddy.domain.Subscription;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SubscriptionRepository extends JpaRepository<Subscription, UUID> {
    Optional<Subscription> findTopByUserIdAndStatusOrderByCreatedAtDesc(UUID userId, String status);
    List<Subscription> findAllByUserIdOrderByCreatedAtDesc(UUID userId);
    Optional<Subscription> findByRazorpayOrderId(String orderId);
    Optional<Subscription> findByRazorpayPaymentId(String paymentId);
}
