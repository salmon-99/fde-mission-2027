package com.placement.portal.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LearningVideoRequest {

    @NotBlank(message = "Video title is required")
    @Size(max = 150, message = "Title must not exceed 150 characters")
    private String title;

    @Size(max = 2000, message = "Description must not exceed 2000 characters")
    private String description;

    @NotBlank(message = "Video URL is required")
    @Size(max = 1000, message = "Video URL must not exceed 1000 characters")
    private String videoUrl;

    @Size(max = 100, message = "Category must not exceed 100 characters")
    private String category;

    @Min(value = 1, message = "Duration must be at least one minute")
    @Max(value = 1440, message = "Duration cannot exceed 1440 minutes")
    private Integer durationMinutes;

    private Boolean published;
}