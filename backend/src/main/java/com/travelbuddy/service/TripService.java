package com.travelbuddy.service;

import com.travelbuddy.domain.Trip;
import com.travelbuddy.domain.User;
import com.travelbuddy.dto.CreateTripRequest;
import com.travelbuddy.dto.TripDto;
import com.travelbuddy.repository.TripRepository;
import com.travelbuddy.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class TripService {

    private final TripRepository tripRepository;
    private final UserRepository userRepository;

    @Transactional
    public TripDto createTrip(CreateTripRequest request, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new NoSuchElementException("User not found: " + userEmail));

        Trip trip = Trip.builder()
                .user(user)
                .title(request.getTitle())
                .origin(request.getOrigin())
                .destination(request.getDestination())
                .departureDate(request.getDepartureDate())
                .returnDate(request.getReturnDate())
                .budgetTotal(request.getBudgetTotal())
                .currency(request.getCurrency() != null ? request.getCurrency() : "USD")
                .partySize(request.getPartySize() > 0 ? request.getPartySize() : 1)
                .build();

        trip = tripRepository.save(trip);
        log.info("Created trip '{}' for user '{}'", trip.getId(), userEmail);
        return toDto(trip);
    }

    @Transactional(readOnly = true)
    public TripDto getTrip(UUID tripId, String userEmail) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new NoSuchElementException("Trip not found: " + tripId));

        if (!trip.getUser().getEmail().equals(userEmail)) {
            log.warn("User '{}' attempted to access trip '{}' owned by '{}'",
                    userEmail, tripId, trip.getUser().getEmail());
            throw new AccessDeniedException("You do not have access to this trip");
        }

        return toDto(trip);
    }

    @Transactional(readOnly = true)
    public List<TripDto> getUserTrips(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new NoSuchElementException("User not found: " + userEmail));

        return tripRepository.findAllByUserId(user.getId())
                .stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    private TripDto toDto(Trip trip) {
        return TripDto.builder()
                .id(trip.getId())
                .userId(trip.getUser().getId())
                .title(trip.getTitle())
                .origin(trip.getOrigin())
                .destination(trip.getDestination())
                .departureDate(trip.getDepartureDate())
                .returnDate(trip.getReturnDate())
                .budgetTotal(trip.getBudgetTotal())
                .currency(trip.getCurrency())
                .partySize(trip.getPartySize())
                .status(trip.getStatus())
                .createdAt(trip.getCreatedAt())
                .updatedAt(trip.getUpdatedAt())
                .build();
    }
}
