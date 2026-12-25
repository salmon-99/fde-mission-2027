package com.placement.portal.service;

import com.placement.portal.dto.CourseRequest;
import com.placement.portal.dto.CourseResponse;

import java.util.List;

public interface CourseService {

    CourseResponse createCourse(CourseRequest request);

    List<CourseResponse> getPublishedCourses();

    List<CourseResponse> getPublishedCoursesByCategory(String category);

    List<CourseResponse> searchPublishedCourses(String query);

    List<CourseResponse> getAllCourses();

    CourseResponse updateCourse(Long courseId, CourseRequest request);

    void deleteCourse(Long courseId);
}
