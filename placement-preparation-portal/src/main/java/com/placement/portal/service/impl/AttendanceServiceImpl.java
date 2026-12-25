
package com.placement.portal.service.impl;

import com.placement.portal.dto.AttendanceResponse;
import com.placement.portal.dto.MarkAttendanceRequest;
import com.placement.portal.entity.Attendance;
import com.placement.portal.entity.User;
import com.placement.portal.enums.AccountStatus;
import com.placement.portal.enums.Role;
import com.placement.portal.repository.AttendanceRepository;
import com.placement.portal.repository.UserRepository;
import com.placement.portal.service.AttendanceService;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

@Service
@Transactional
public class AttendanceServiceImpl implements AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final UserRepository userRepository;

    public AttendanceServiceImpl(
            AttendanceRepository attendanceRepository,
            UserRepository userRepository) {
        this.attendanceRepository = attendanceRepository;
        this.userRepository = userRepository;
    }

    @Override
    public AttendanceResponse recordAttendance(MarkAttendanceRequest request) {
        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Attendance request is required"
            );
        }

        String email = request.getStudentEmail()
                .trim()
                .toLowerCase(Locale.ROOT);

        User student = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Student was not found"
                ));

        if (student.getRole() != Role.STUDENT) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Attendance can only be recorded for a student"
            );
        }

        if (student.getStatus() != AccountStatus.ACTIVE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Student account is not active"
            );
        }

        if (attendanceRepository.existsByStudent_IdAndAttendanceDate(
                student.getId(),
                request.getAttendanceDate())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Attendance is already recorded for this student and date"
            );
        }

        Attendance attendance = new Attendance();
        attendance.setStudent(student);
        attendance.setAttendanceDate(request.getAttendanceDate());
        attendance.setStatus(request.getStatus());
        attendance.setNote(request.getNote());

        return toResponse(attendanceRepository.save(attendance));
    }

    @Override
    @Transactional(readOnly = true)
    public List<AttendanceResponse> getStudentAttendance(
            String studentEmail,
            LocalDate from,
            LocalDate to) {

        User student = userRepository
                .findByEmailIgnoreCase(studentEmail.trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Student was not found"
                ));

        if ((from == null) != (to == null)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Provide both 'from' and 'to' dates, or neither"
            );
        }

        List<Attendance> records;

        if (from == null) {
            records = attendanceRepository
                    .findByStudent_IdOrderByAttendanceDateDesc(student.getId());
        } else {
            if (from.isAfter(to)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "'from' date must not be after 'to' date"
                );
            }

            records = attendanceRepository
                    .findByStudent_IdAndAttendanceDateBetweenOrderByAttendanceDateDesc(
                            student.getId(),
                            from,
                            to
                    );
        }

        return records.stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<AttendanceResponse> getAttendanceForDate(LocalDate date) {
        if (date == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Attendance date is required"
            );
        }

        return attendanceRepository
                .findByAttendanceDateOrderByStudent_NameAsc(date)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private AttendanceResponse toResponse(Attendance attendance) {
        User student = attendance.getStudent();

        return AttendanceResponse.builder()
                .id(attendance.getId())
                .studentId(student.getId())
                .studentName(student.getName())
                .studentEmail(student.getEmail())
                .attendanceDate(attendance.getAttendanceDate())
                .status(attendance.getStatus())
                .note(attendance.getNote())
                .build();
    }
}