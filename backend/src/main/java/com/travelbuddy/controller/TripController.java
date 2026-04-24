package com.travelbuddy.controller;

import com.travelbuddy.dto.CreateTripRequest;
import com.travelbuddy.dto.TripDto;
import com.travelbuddy.service.TripService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/v1/trips")
@RequiredArgsConstructor
public class TripController {

    private final TripService tripService;

    @PostMapping
    public ResponseEntity<TripDto> createTrip(
            @Valid @RequestBody CreateTripRequest request,
            Authentication authentication) {
        String userEmail = authentication.getName();
        log.debug("Create trip request from user: {}", userEmail);
        TripDto trip = tripService.createTrip(request, userEmail);
        return ResponseEntity.status(HttpStatus.CREATED).body(trip);
    }

    @GetMapping
    public ResponseEntity<List<TripDto>> getUserTrips(Authentication authentication) {
        String userEmail = authentication.getName();
        log.debug("Get trips request from user: {}", userEmail);
        List<TripDto> trips = tripService.getUserTrips(userEmail);
        return ResponseEntity.ok(trips);
    }

    @GetMapping("/{tripId}")
    public ResponseEntity<TripDto> getTrip(
            @PathVariable UUID tripId,
            Authentication authentication) {
        String userEmail = authentication.getName();
        log.debug("Get trip '{}' request from user: {}", tripId, userEmail);
        TripDto trip = tripService.getTrip(tripId, userEmail);
        return ResponseEntity.ok(trip);
    }
}
