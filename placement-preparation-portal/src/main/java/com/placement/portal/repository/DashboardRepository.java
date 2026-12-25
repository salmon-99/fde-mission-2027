package com.placement.portal.repository;

import com.placement.portal.document.Dashboard;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface DashboardRepository extends MongoRepository<Dashboard, String> {

    Optional<Dashboard> findByStudentId(String studentId);
}
