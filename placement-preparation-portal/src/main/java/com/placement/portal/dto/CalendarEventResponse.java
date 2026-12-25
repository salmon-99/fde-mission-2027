package com.placement.portal.dto;

import com.placement.portal.enums.CalendarEventType;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class CalendarEventResponse {

    private Long id;
    private String title;
    private String description;
    private CalendarEventType type;
    private LocalDateTime startsAt;
    private LocalDateTime endsAt;
    private String meetingUrl;
}