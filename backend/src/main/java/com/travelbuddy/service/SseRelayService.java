package com.travelbuddy.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.travelbuddy.domain.Trip;
import com.travelbuddy.repository.TripRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Flux;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class SseRelayService {

    private static final String SESSION_KEY_PREFIX = "sse:session:";
    private static final long SESSION_TTL_SECONDS = 3600L;

    private final TripRepository tripRepository;
    private final StringRedisTemplate stringRedisTemplate;
    private final ObjectMapper objectMapper;
    private final WebClient agentsWebClient;

    /**
     * Stores trip context in Redis and returns a session ID that the browser
     * will use to open the SSE stream.
     */
    public String startPlanningSession(UUID tripId, String userEmail) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new NoSuchElementException("Trip not found: " + tripId));

        if (!trip.getUser().getEmail().equals(userEmail)) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "You do not have access to this trip");
        }

        String sessionId = UUID.randomUUID().toString();
        String redisKey = SESSION_KEY_PREFIX + sessionId;

        try {
            // Build a lightweight map to store in Redis (avoids lazy-load issues)
            Map<String, Object> tripMap = buildTripMap(trip);
            String tripJson = objectMapper.writeValueAsString(tripMap);
            stringRedisTemplate.opsForValue()
                    .set(redisKey, tripJson, Duration.ofSeconds(SESSION_TTL_SECONDS));
            log.info("Started planning session '{}' for trip '{}' by user '{}'",
                    sessionId, tripId, userEmail);
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize trip to JSON for session '{}'", sessionId, e);
            throw new RuntimeException("Failed to start planning session", e);
        }

        return sessionId;
    }

    /**
     * Retrieves the trip context from Redis, POSTs a planning request to the
     * Python orchestration service, and streams the SSE response back.
     */
    public Flux<String> streamPlanningEvents(String sessionId) {
        String redisKey = SESSION_KEY_PREFIX + sessionId;
        String tripJson = stringRedisTemplate.opsForValue().get(redisKey);

        if (tripJson == null) {
            log.warn("No session found for sessionId '{}'", sessionId);
            return Flux.error(new NoSuchElementException("Planning session not found or expired: " + sessionId));
        }

        // Build the request body for the Python orchestrator
        String planRequestJson;
        try {
            Map<String, Object> tripData = objectMapper.readValue(tripJson,
                    new com.fasterxml.jackson.core.type.TypeReference<Map<String, Object>>() {});
            Map<String, Object> planRequest = new HashMap<>(tripData);
            planRequest.put("session_id", sessionId);
            planRequestJson = objectMapper.writeValueAsString(planRequest);
        } catch (JsonProcessingException e) {
            log.error("Failed to build plan request for session '{}'", sessionId, e);
            return Flux.error(new RuntimeException("Failed to build planning request", e));
        }

        log.info("Streaming planning events for session '{}'", sessionId);

        return agentsWebClient.post()
                .uri("/orchestrate")
                .contentType(MediaType.APPLICATION_JSON)
                .accept(MediaType.TEXT_EVENT_STREAM)
                .bodyValue(planRequestJson)
                .retrieve()
                .bodyToFlux(String.class)
                .doOnError(err -> log.error("Error streaming from agents for session '{}'", sessionId, err))
                .doOnComplete(() -> log.info("SSE stream completed for session '{}'", sessionId));
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    private Map<String, Object> buildTripMap(Trip trip) {
        Map<String, Object> map = new HashMap<>();
        map.put("trip_id", trip.getId().toString());
        map.put("user_id", trip.getUser().getId().toString());
        map.put("title", trip.getTitle());
        map.put("origin", trip.getOrigin());
        map.put("destination", trip.getDestination());
        map.put("departure_date", trip.getDepartureDate() != null
                ? trip.getDepartureDate().toString() : null);
        map.put("return_date", trip.getReturnDate() != null
                ? trip.getReturnDate().toString() : null);
        map.put("budget_total", trip.getBudgetTotal());
        map.put("currency", trip.getCurrency());
        map.put("party_size", trip.getPartySize());
        map.put("status", trip.getStatus());
        return map;
    }
}
