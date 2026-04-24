package com.travelbuddy.repository;

import com.travelbuddy.domain.TripSegment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface TripSegmentRepository extends JpaRepository<TripSegment, UUID> {

    List<TripSegment> findAllByTripId(UUID tripId);
}
