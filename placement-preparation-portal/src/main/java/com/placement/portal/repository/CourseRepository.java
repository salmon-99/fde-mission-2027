package com.placement.portal.repository;

import com.placement.portal.entity.Course;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CourseRepository extends JpaRepository<Course, Long> {

    List<Course> findByPublishedTrueOrderByCreatedAtDesc();

    List<Course> findByCategoryIgnoreCaseAndPublishedTrueOrderByCreatedAtDesc(
            String category
    );

    List<Course> findByTitleContainingIgnoreCaseAndPublishedTrueOrderByCreatedAtDesc(
            String title
    );
}
