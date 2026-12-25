package com.placement.portal.repository;

import com.placement.portal.entity.CalendarEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface CalendarEventRepository
        extends JpaRepository<CalendarEvent, Long> {

    List<CalendarEvent>
    findByStartsAtLessThanAndEndsAtGreaterThanOrderByStartsAtAsc(
            LocalDateTime dayEnd,
            LocalDateTime dayStart
    );
}