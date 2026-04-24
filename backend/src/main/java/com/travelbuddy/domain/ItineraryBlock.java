package com.travelbuddy.domain;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

@Entity
@Table(name = "itinerary_blocks", indexes = {
    @Index(name = "idx_block_itin", columnList = "itinerary_id"),
    @Index(name = "idx_block_day", columnList = "itinerary_id, day_number")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ItineraryBlock {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(updatable = false, nullable = false, columnDefinition = "VARCHAR(36)")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "itinerary_id", nullable = false)
    private Itinerary itinerary;

    @Column(nullable = false)
    private int dayNumber;

    @Column
    private LocalDate blockDate;

    @Column
    private LocalTime startTime;

    @Column
    private LocalTime endTime;

    @Column(nullable = false, length = 30)
    private String blockType; // TRANSPORT | ACCOMMODATION | ATTRACTION | MEAL | FREE

    @Column(nullable = false, length = 255)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(length = 255)
    private String locationName;

    @Column(columnDefinition = "TEXT")
    private String locationAddress;

    @Column
    private Double lat;

    @Column
    private Double lng;

    @Column(precision = 10, scale = 2)
    private BigDecimal price;

    @Column(length = 3)
    private String currency;

    @Column(columnDefinition = "TEXT")
    private String bookingUrl;

    @Column(length = 100)
    private String provider;

    @Column
    private int sortOrder;

    @Column(columnDefinition = "LONGTEXT")
    private String rawData;
}
