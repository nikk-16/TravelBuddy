package com.travelbuddy.domain;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "trip_segments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TripSegment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(updatable = false, nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "trip_id", nullable = false)
    private Trip trip;

    @Column
    private String segmentType;

    @Column
    private String providerName;

    @Column
    private String providerRef;

    @Column
    private String originCode;

    @Column
    private String destinationCode;

    @Column
    private Instant departureDatetime;

    @Column
    private Instant arrivalDatetime;

    @Column(precision = 19, scale = 4)
    private BigDecimal price;

    @Column(length = 3)
    private String currency;

    @Column
    @Builder.Default
    private boolean isSelected = false;

    @Column(columnDefinition = "text")
    private String rawData;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;
}
