package com.placement.portal.repository;

import com.placement.portal.document.Drive;
import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface DriveRepository extends MongoRepository<Drive, String> {
    List<Drive> findByActiveTrueOrderByDeadlineAsc();
}