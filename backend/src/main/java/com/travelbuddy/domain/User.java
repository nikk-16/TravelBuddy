package com.travelbuddy.domain;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "users", indexes = {
    @Index(name = "idx_users_email", columnList = "email", unique = true)
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(updatable = false, nullable = false, columnDefinition = "VARCHAR(36)")
    private UUID id;

    @Column(unique = true, nullable = false, length = 255)
    private String email;

    @Column(nullable = false)
    private String passwordHash;

    @Column(nullable = false, length = 100)
    @Builder.Default
    private String fullName = "";

    @Column(length = 20)
    @Builder.Default
    private String subscriptionTier = "FREE"; // FREE | PAID

    @Column(length = 20)
    @Builder.Default
    private String subscriptionStatus = "NONE"; // NONE | ACTIVE | EXPIRED | CANCELLED

    @Column
    private Instant subscriptionExpiry;

    @Column(length = 100)
    private String razorpayCustomerId;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private Instant updatedAt;

    public boolean isPaid() {
        return "PAID".equals(subscriptionTier) &&
               "ACTIVE".equals(subscriptionStatus) &&
               (subscriptionExpiry == null || subscriptionExpiry.isAfter(Instant.now()));
    }
}
