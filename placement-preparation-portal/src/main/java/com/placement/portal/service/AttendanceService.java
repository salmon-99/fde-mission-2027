package com.placement.portal.service;

import com.placement.portal.dto.AttendanceResponse;
import com.placement.portal.dto.MarkAttendanceRequest;

import java.time.LocalDate;
import java.util.List;

public interface AttendanceService {

    AttendanceResponse recordAttendance(MarkAttendanceRequest request);

    List<AttendanceResponse> getStudentAttendance(
            String studentEmail,
            LocalDate from,
            LocalDate to
    );

    List<AttendanceResponse> getAttendanceForDate(LocalDate date);
}
