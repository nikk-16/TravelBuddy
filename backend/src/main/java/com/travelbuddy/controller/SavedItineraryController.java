package com.travelbuddy.controller;

import com.travelbuddy.dto.SavedItineraryDto;
import com.travelbuddy.service.SavedItineraryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/saved-itineraries")
@RequiredArgsConstructor
public class SavedItineraryController {

    private final SavedItineraryService savedItineraryService;

    @PostMapping
    public ResponseEntity<SavedItineraryDto> save(
            @RequestBody Map<String, String> body,
            Authentication auth) {
        UUID tripId = UUID.fromString(body.get("tripId"));
        String name = body.get("name");
        return ResponseEntity.ok(savedItineraryService.saveItinerary(tripId, name, auth.getName()));
    }

    @GetMapping
    public ResponseEntity<List<SavedItineraryDto>> getAll(Authentication auth) {
        return ResponseEntity.ok(savedItineraryService.getSavedItineraries(auth.getName()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id, Authentication auth) {
        savedItineraryService.deleteSavedItinerary(id, auth.getName());
        return ResponseEntity.noContent().build();
    }
}
