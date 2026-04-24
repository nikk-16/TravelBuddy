package com.travelbuddy.controller;

import com.travelbuddy.dto.UserProfileDto;
import com.travelbuddy.service.UserProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserProfileService userProfileService;

    @GetMapping("/me")
    public ResponseEntity<UserProfileDto> getProfile(Authentication auth) {
        return ResponseEntity.ok(userProfileService.getProfile(auth.getName()));
    }

    @PatchMapping("/me")
    public ResponseEntity<UserProfileDto> updateProfile(
            @RequestBody Map<String, String> body,
            Authentication auth) {
        return ResponseEntity.ok(
            userProfileService.updateProfile(auth.getName(), body.get("fullName")));
    }
}
