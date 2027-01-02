package com.placement.portal.repository;

import com.placement.portal.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface AttendanceRepository
        extends JpaRepository<Attendance, Long> {

    List<Attendance> findByStudent_IdOrderByAttendanceDateDesc(Long studentId);

    List<Attendance> findByStudent_IdAndAttendanceDateBetweenOrderByAttendanceDateDesc(
            Long studentId,
            LocalDate startDate,
            LocalDate endDate
    );

    Optional<Attendance> findByStudent_IdAndAttendanceDate(
            Long studentId,
            LocalDate attendanceDate
    );

    boolean existsByStudent_IdAndAttendanceDate(
            Long studentId,
            LocalDate attendanceDate
    );

    List<Attendance> findByAttendanceDateOrderByStudent_NameAsc(
            LocalDate attendanceDate
    );
}