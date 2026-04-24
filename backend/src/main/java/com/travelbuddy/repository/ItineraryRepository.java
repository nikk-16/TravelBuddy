package com.travelbuddy.repository;

import com.travelbuddy.domain.Itinerary;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface ItineraryRepository extends JpaRepository<Itinerary, UUID> {
    Optional<Itinerary> findByTripId(UUID tripId);
}
