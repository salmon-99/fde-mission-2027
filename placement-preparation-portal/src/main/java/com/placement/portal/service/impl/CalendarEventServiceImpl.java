
package com.placement.portal.service.impl;

import com.placement.portal.dto.CalendarEventRequest;
import com.placement.portal.dto.CalendarEventResponse;
import com.placement.portal.entity.CalendarEvent;
import com.placement.portal.repository.CalendarEventRepository;
import com.placement.portal.service.CalendarEventService;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

@Service
@Transactional
public class CalendarEventServiceImpl implements CalendarEventService {

    private final CalendarEventRepository eventRepository;

    public CalendarEventServiceImpl(CalendarEventRepository eventRepository) {
        this.eventRepository = eventRepository;
    }

    @Override
    public CalendarEventResponse createEvent(CalendarEventRequest request) {
        validateRequest(request);

        CalendarEvent event = new CalendarEvent();
        copyRequestToEntity(request, event);

        return toResponse(eventRepository.save(event));
    }

    @Override
    @Transactional(readOnly = true)
    public List<CalendarEventResponse> getEventsForDay(LocalDate date) {
        if (date == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Calendar date is required"
            );
        }

        var dayStart = date.atStartOfDay();
        var nextDayStart = date.plusDays(1).atStartOfDay();

        return eventRepository
                .findByStartsAtLessThanAndEndsAtGreaterThanOrderByStartsAtAsc(
                        nextDayStart,
                        dayStart
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public CalendarEventResponse updateEvent(
            Long eventId,
            CalendarEventRequest request) {

        validateRequest(request);

        CalendarEvent event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Calendar event was not found"
                ));

        copyRequestToEntity(request, event);

        return toResponse(eventRepository.save(event));
    }

    @Override
    public void deleteEvent(Long eventId) {
        CalendarEvent event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Calendar event was not found"
                ));

        eventRepository.delete(event);
    }

    private void validateRequest(CalendarEventRequest request) {
        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Calendar event request is required"
            );
        }

        if (request.getStartsAt() == null || request.getEndsAt() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Start and end date/time are required"
            );
        }

        if (!request.getEndsAt().isAfter(request.getStartsAt())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Event end must be after its start"
            );
        }
    }

    private void copyRequestToEntity(
            CalendarEventRequest request,
            CalendarEvent event) {

        event.setTitle(request.getTitle().trim());
        event.setDescription(request.getDescription());
        event.setType(request.getType());
        event.setStartsAt(request.getStartsAt());
        event.setEndsAt(request.getEndsAt());
        event.setMeetingUrl(request.getMeetingUrl());
    }

    private CalendarEventResponse toResponse(CalendarEvent event) {
        return CalendarEventResponse.builder()
                .id(event.getId())
                .title(event.getTitle())
                .description(event.getDescription())
                .type(event.getType())
                .startsAt(event.getStartsAt())
                .endsAt(event.getEndsAt())
                .meetingUrl(event.getMeetingUrl())
                .build();
    }
}