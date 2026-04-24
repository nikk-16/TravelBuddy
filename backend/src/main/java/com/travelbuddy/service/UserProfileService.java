package com.travelbuddy.service;

import com.travelbuddy.domain.User;
import com.travelbuddy.dto.UserProfileDto;
import com.travelbuddy.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserProfileService {

    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public UserProfileDto getProfile(String email) {
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new RuntimeException("User not found"));
        return toDto(user);
    }

    @Transactional
    public UserProfileDto updateProfile(String email, String fullName) {
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new RuntimeException("User not found"));
        user.setFullName(fullName);
        userRepository.save(user);
        return toDto(user);
    }

    private UserProfileDto toDto(User user) {
        return UserProfileDto.builder()
            .id(user.getId())
            .email(user.getEmail())
            .fullName(user.getFullName())
            .subscriptionTier(user.getSubscriptionTier())
            .subscriptionStatus(user.getSubscriptionStatus())
            .subscriptionExpiry(user.getSubscriptionExpiry())
            .canDownloadPdf(true)
            .canSaveItineraries(true)
            .createdAt(user.getCreatedAt())
            .build();
    }
}
