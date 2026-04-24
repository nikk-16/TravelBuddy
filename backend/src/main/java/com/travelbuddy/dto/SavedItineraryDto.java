package com.travelbuddy.dto;

import lombok.*;
import java.time.Instant;
import java.util.UUID;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class SavedItineraryDto {
    private UUID id;
    private UUID tripId;
    private String name;
    private String origin;
    private String destination;
    private String departureDate;
    private String returnDate;
    private boolean accessible;
    private Instant expiresAt;
    private Instant createdAt;
}
