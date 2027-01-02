package com.placement.portal.dto;

import com.placement.portal.enums.AttendanceStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class MarkAttendanceRequest {

    @NotBlank(message = "Student email is required")
    @Email(message = "Enter a valid email address")
    private String studentEmail;

    @NotNull(message = "Attendance date is required")
    private LocalDate attendanceDate;

    @NotNull(message = "Attendance status is required")
    private AttendanceStatus status;

    @Size(max = 500, message = "Note must not exceed 500 characters")
    private String note;
}