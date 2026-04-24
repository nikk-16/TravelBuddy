package com.travelbuddy.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TripDto {

    private UUID id;
    private UUID userId;
    private String title;
    private String origin;
    private String destination;
    private LocalDate departureDate;
    private LocalDate returnDate;
    private BigDecimal budgetTotal;
    private String currency;
    private int partySize;
    private String status;
    private Instant createdAt;
    private Instant updatedAt;
}
