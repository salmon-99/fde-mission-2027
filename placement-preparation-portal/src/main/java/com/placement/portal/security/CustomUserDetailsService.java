
package com.placement.portal.security;

import com.placement.portal.entity.User;
import com.placement.portal.enums.AccountStatus;
import com.placement.portal.repository.UserRepository;

import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public CustomUserDetailsService(
            UserRepository userRepository
    ) {
        this.userRepository = userRepository;
    }

    // ==========================================
    // LOAD USER BY EMAIL
    // ==========================================

    @Override
    public UserDetails loadUserByUsername(String email)
            throws UsernameNotFoundException {

        if (email == null || email.isBlank()) {

            throw new UsernameNotFoundException(
                    "Invalid email or password"
            );
        }

        String normalizedEmail = email
                .trim()
                .toLowerCase(Locale.ROOT);

        // FIND USER FROM MYSQL DATABASE

        User user = userRepository
                .findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() ->
                        new UsernameNotFoundException(
                                "Invalid email or password"
                        )
                );

        // ==========================================
        // CHECK ACCOUNT STATUS
        // ==========================================

        boolean isActive =
                user.getStatus() == AccountStatus.ACTIVE;

        boolean isSuspended =
                user.getStatus() == AccountStatus.SUSPENDED;

        // ==========================================
        // BUILD SPRING SECURITY USER
        // ==========================================

        return org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail())
                .password(user.getPassword())
                .roles(user.getRole().name())
                .disabled(!isActive)
                .accountLocked(isSuspended)
                .accountExpired(false)
                .credentialsExpired(false)
                .build();
    }
}
