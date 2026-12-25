package com.placement.portal.repository;

import com.placement.portal.entity.LearningVideo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LearningVideoRepository
        extends JpaRepository<LearningVideo, Long> {

    List<LearningVideo> findByPublishedTrueOrderByCreatedAtDesc();

    List<LearningVideo> findByCategoryIgnoreCaseAndPublishedTrueOrderByCreatedAtDesc(
            String category
    );

    List<LearningVideo> findByTitleContainingIgnoreCaseAndPublishedTrueOrderByCreatedAtDesc(
            String title
    );
}