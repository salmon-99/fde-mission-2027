
package com.placement.portal.dto;

import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class LearningVideoResponse {

    private Long id;
    private String title;
    private String description;
    private String videoUrl;
    private String category;
    private Integer durationMinutes;
    private boolean published;
    private LocalDateTime createdAt;
}