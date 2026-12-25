
package com.placement.portal.service.impl;

import com.placement.portal.dto.CourseRequest;
import com.placement.portal.dto.CourseResponse;
import com.placement.portal.entity.Course;
import com.placement.portal.repository.CourseRepository;
import com.placement.portal.service.CourseService;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
@Transactional
public class CourseServiceImpl implements CourseService {

    private final CourseRepository courseRepository;

    public CourseServiceImpl(CourseRepository courseRepository) {
        this.courseRepository = courseRepository;
    }

    @Override
    public CourseResponse createCourse(CourseRequest request) {
        validateRequest(request);

        Course course = new Course();
        copyRequestToEntity(request, course);

        return toResponse(courseRepository.save(course));
    }

    @Override
    @Transactional(readOnly = true)
    public List<CourseResponse> getPublishedCourses() {
        return courseRepository.findByPublishedTrueOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<CourseResponse> getPublishedCoursesByCategory(String category) {
        if (category == null || category.isBlank()) {
            return getPublishedCourses();
        }

        return courseRepository
                .findByCategoryIgnoreCaseAndPublishedTrueOrderByCreatedAtDesc(
                        category.trim()
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<CourseResponse> searchPublishedCourses(String query) {
        if (query == null || query.isBlank()) {
            return getPublishedCourses();
        }

        return courseRepository
                .findByTitleContainingIgnoreCaseAndPublishedTrueOrderByCreatedAtDesc(
                        query.trim()
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<CourseResponse> getAllCourses() {
        return courseRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public CourseResponse updateCourse(
            Long courseId,
            CourseRequest request) {

        validateRequest(request);

        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Course was not found"
                ));

        copyRequestToEntity(request, course);

        return toResponse(courseRepository.save(course));
    }

    @Override
    public void deleteCourse(Long courseId) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Course was not found"
                ));

        courseRepository.delete(course);
    }

    private void validateRequest(CourseRequest request) {
        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Course request is required"
            );
        }

        if (request.getTitle() == null || request.getTitle().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Course title is required"
            );
        }

        if (request.getCategory() == null
                || request.getCategory().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Course category is required"
            );
        }

        if (request.getLevel() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Course level is required"
            );
        }
    }

    private void copyRequestToEntity(
            CourseRequest request,
            Course course) {

        course.setTitle(request.getTitle().trim());
        course.setDescription(request.getDescription());
        course.setCategory(request.getCategory().trim().toLowerCase(Locale.ROOT));
        course.setInstructorName(request.getInstructorName());
        course.setLevel(request.getLevel());
        course.setThumbnailUrl(request.getThumbnailUrl());
        course.setPublished(Boolean.TRUE.equals(request.getPublished()));
    }

    private CourseResponse toResponse(Course course) {
        return CourseResponse.builder()
                .id(course.getId())
                .title(course.getTitle())
                .description(course.getDescription())
                .category(course.getCategory())
                .instructorName(course.getInstructorName())
                .level(course.getLevel())
                .thumbnailUrl(course.getThumbnailUrl())
                .published(course.isPublished())
                .createdAt(course.getCreatedAt())
                .build();
    }
}