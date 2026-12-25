package com.placement.portal.dto;

import com.placement.portal.enums.CourseLevel;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class CourseResponse {

    private Long id;
    private String title;
    private String description;
    private String category;
    private String instructorName;
    private CourseLevel level;
    private String thumbnailUrl;
    private boolean published;
    private LocalDateTime createdAt;
}