package com.placement.portal.repository;

import com.placement.portal.entity.User;
import com.placement.portal.enums.AccountStatus;
import com.placement.portal.enums.Role;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    List<User> findByRole(Role role);

    List<User> findByStatus(AccountStatus status);

    long countByRole(Role role);

    long countByStatus(AccountStatus status);
}