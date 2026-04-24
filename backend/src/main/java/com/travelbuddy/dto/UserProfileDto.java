package com.travelbuddy.dto;

import lombok.*;
import java.time.Instant;
import java.util.UUID;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class UserProfileDto {
    private UUID id;
    private String email;
    private String fullName;
    private String subscriptionTier;
    private String subscriptionStatus;
    private Instant subscriptionExpiry;
    private boolean canDownloadPdf;
    private boolean canSaveItineraries;
    private Instant createdAt;
}
