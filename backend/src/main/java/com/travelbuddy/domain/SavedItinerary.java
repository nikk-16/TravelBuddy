package com.travelbuddy.domain;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "saved_itineraries", indexes = {
    @Index(name = "idx_saved_user", columnList = "user_id"),
    @Index(name = "idx_saved_trip", columnList = "trip_id"),
    @Index(name = "idx_saved_expiry", columnList = "expires_at")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SavedItinerary {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(updatable = false, nullable = false, columnDefinition = "VARCHAR(36)")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "trip_id", nullable = false)
    private Trip trip;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(columnDefinition = "LONGTEXT")
    private String itineraryJson; // Full itinerary JSON snapshot

    @Column
    private Instant expiresAt; // null = permanent (while subscription active); set when sub expires

    @Column(nullable = false)
    @Builder.Default
    private boolean accessible = true; // false = subscription lapsed + grace period ended

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;
}
