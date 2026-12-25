package com.placement.portal.controller;

import com.placement.portal.document.Drive;
import com.placement.portal.service.DriveService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/drives")
@PreAuthorize("hasRole('ADMIN')")
public class AdminDriveController {

    private final DriveService driveService;

    public AdminDriveController(DriveService driveService) {
        this.driveService = driveService;
    }

    @GetMapping
    public List<Drive> getAllDrives() {
        return driveService.getAllDrives();
    }

    @PostMapping
    public ResponseEntity<Drive> createDrive(@RequestBody Drive drive) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(driveService.createDrive(drive));
    }

    @PutMapping("/{driveId}")
    public Drive updateDrive(
            @PathVariable String driveId,
            @RequestBody Drive drive) {
        return driveService.updateDrive(driveId, drive);
    }

    @DeleteMapping("/{driveId}")
    public ResponseEntity<Void> deleteDrive(@PathVariable String driveId) {
        driveService.deleteDrive(driveId);
        return ResponseEntity.noContent().build();
    }
}