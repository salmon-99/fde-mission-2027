package com.placement.portal.dto;

import com.placement.portal.enums.AttendanceStatus;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDate;

@Getter
@Builder
public class AttendanceResponse {

    private Long id;
    private Long studentId;
    private String studentName;
    private String studentEmail;
    private LocalDate attendanceDate;
    private AttendanceStatus status;
    private String note;
}