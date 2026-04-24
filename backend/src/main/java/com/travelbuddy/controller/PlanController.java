package com.travelbuddy.controller;

import com.travelbuddy.dto.PlanStartRequest;
import com.travelbuddy.dto.PlanStartResponse;
import com.travelbuddy.service.SseRelayService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/v1/plan")
@RequiredArgsConstructor
public class PlanController {

    private final SseRelayService sseRelayService;

    @PostMapping("/start")
    public ResponseEntity<PlanStartResponse> startPlanning(
            @Valid @RequestBody PlanStartRequest request,
            Authentication authentication) {
        String userEmail = authentication.getName();
        log.debug("Start planning request for trip '{}' by user '{}'",
                request.getTripId(), userEmail);

        String sessionId = sseRelayService.startPlanningSession(request.getTripId(), userEmail);

        PlanStartResponse response = PlanStartResponse.builder()
                .sessionId(sessionId)
                .tripId(request.getTripId())
                .build();

        return ResponseEntity.ok(response);
    }
}
