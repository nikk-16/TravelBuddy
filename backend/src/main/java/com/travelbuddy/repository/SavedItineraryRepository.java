package com.travelbuddy.repository;

import com.travelbuddy.domain.SavedItinerary;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SavedItineraryRepository extends JpaRepository<SavedItinerary, UUID> {
    List<SavedItinerary> findAllByUserIdAndAccessibleTrueOrderByCreatedAtDesc(UUID userId);
    Optional<SavedItinerary> findByIdAndUserId(UUID id, UUID userId);

    @Modifying
    @Query("UPDATE SavedItinerary s SET s.accessible = false WHERE s.expiresAt < :now AND s.accessible = true")
    int expireOldItineraries(@Param("now") Instant now);

    @Query("SELECT COUNT(s) FROM SavedItinerary s WHERE s.user.id = :userId AND s.accessible = true")
    long countAccessibleByUserId(@Param("userId") UUID userId);
}
