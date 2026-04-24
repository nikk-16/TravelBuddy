package com.travelbuddy.dto;

import lombok.*;
import java.time.Instant;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class SubscriptionStatusDto {
    private String tier;
    private String status;
    private Instant expiry;
    private boolean active;
    private String plan;
    private Instant nextRenewal;
}
