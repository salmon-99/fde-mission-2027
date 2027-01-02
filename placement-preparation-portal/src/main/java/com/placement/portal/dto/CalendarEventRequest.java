
package com.placement.portal.dto;

import com.placement.portal.enums.CalendarEventType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class CalendarEventRequest {

    @NotBlank(message = "Event title is required")
    @Size(max = 120, message = "Title must not exceed 120 characters")
    private String title;

    @Size(max = 2000, message = "Description must not exceed 2000 characters")
    private String description;

    @NotNull(message = "Event type is required")
    private CalendarEventType type;

    @NotNull(message = "Start date and time are required")
    private LocalDateTime startsAt;

    @NotNull(message = "End date and time are required")
    private LocalDateTime endsAt;

    @Size(max = 500, message = "Meeting URL must not exceed 500 characters")
    private String meetingUrl;
}