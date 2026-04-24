package com.travelbuddy.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor
public class SubscriptionOrderRequest {
    @NotBlank
    @Pattern(regexp = "MONTHLY|YEARLY")
    private String plan;
}
