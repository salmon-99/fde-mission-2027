
package com.placement.portal.service;

import com.placement.portal.dto.CalendarEventRequest;
import com.placement.portal.dto.CalendarEventResponse;

import java.time.LocalDate;
import java.util.List;

public interface CalendarEventService {

    CalendarEventResponse createEvent(CalendarEventRequest request);

    List<CalendarEventResponse> getEventsForDay(LocalDate date);

    CalendarEventResponse updateEvent(
            Long eventId,
            CalendarEventRequest request
    );

    void deleteEvent(Long eventId);
}