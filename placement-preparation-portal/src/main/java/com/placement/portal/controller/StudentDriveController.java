package com.placement.portal.controller;

import com.placement.portal.document.Drive;
import com.placement.portal.service.DriveService;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/student/drives")
public class StudentDriveController {

    private final DriveService driveService;

    public StudentDriveController(DriveService driveService) {
        this.driveService = driveService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('STUDENT', 'ADMIN')")
    public List<Drive> getDrives() {
        return driveService.getActiveDrives();
    }
}