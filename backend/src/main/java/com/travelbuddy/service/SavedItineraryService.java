package com.travelbuddy.service;

import com.travelbuddy.domain.SavedItinerary;
import com.travelbuddy.domain.Trip;
import com.travelbuddy.domain.User;
import com.travelbuddy.dto.SavedItineraryDto;
import com.travelbuddy.exception.AccessDeniedException;
import com.travelbuddy.repository.SavedItineraryRepository;
import com.travelbuddy.repository.TripRepository;
import com.travelbuddy.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class SavedItineraryService {

    private final SavedItineraryRepository savedItineraryRepository;
    private final TripRepository tripRepository;
    private final UserRepository userRepository;

    @Transactional
    public SavedItineraryDto saveItinerary(UUID tripId, String name, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
            .orElseThrow(() -> new RuntimeException("User not found"));
        Trip trip = tripRepository.findById(tripId)
            .orElseThrow(() -> new RuntimeException("Trip not found"));

        if (!trip.getUser().getId().equals(user.getId())) {
            throw new AccessDeniedException("Access denied");
        }

        SavedItinerary saved = SavedItinerary.builder()
            .user(user)
            .trip(trip)
            .name(name != null ? name : trip.getOrigin() + " to " + trip.getDestination())
            .expiresAt(null)
            .accessible(true)
            .build();

        saved = savedItineraryRepository.save(saved);
        return toDto(saved, trip);
    }

    @Transactional(readOnly = true)
    public List<SavedItineraryDto> getSavedItineraries(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
            .orElseThrow(() -> new RuntimeException("User not found"));
        return savedItineraryRepository
            .findAllByUserIdAndAccessibleTrueOrderByCreatedAtDesc(user.getId())
            .stream()
            .map(s -> toDto(s, s.getTrip()))
            .collect(Collectors.toList());
    }

    @Transactional
    public void deleteSavedItinerary(UUID savedId, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
            .orElseThrow(() -> new RuntimeException("User not found"));
        SavedItinerary saved = savedItineraryRepository.findByIdAndUserId(savedId, user.getId())
            .orElseThrow(() -> new RuntimeException("Saved itinerary not found"));
        savedItineraryRepository.delete(saved);
    }

    private SavedItineraryDto toDto(SavedItinerary s, Trip trip) {
        return SavedItineraryDto.builder()
            .id(s.getId())
            .tripId(trip.getId())
            .name(s.getName())
            .origin(trip.getOrigin())
            .destination(trip.getDestination())
            .departureDate(trip.getDepartureDate().toString())
            .returnDate(trip.getReturnDate() != null ? trip.getReturnDate().toString() : null)
            .accessible(s.isAccessible())
            .expiresAt(s.getExpiresAt())
            .createdAt(s.getCreatedAt())
            .build();
    }
}
