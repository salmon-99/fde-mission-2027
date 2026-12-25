package com.placement.portal.service;

import com.placement.portal.document.Drive;
import com.placement.portal.repository.DriveRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DriveService {

    private final DriveRepository driveRepository;

    public DriveService(DriveRepository driveRepository) {
        this.driveRepository = driveRepository;
    }

    public List<Drive> getActiveDrives() {
        return driveRepository.findByActiveTrueOrderByDeadlineAsc();
    }

    public List<Drive> getAllDrives() {
        return driveRepository.findAll();
    }

    public Drive createDrive(Drive drive) {
        validate(drive);
        drive.setId(null);
        return driveRepository.save(drive);
    }

    public Drive updateDrive(String id, Drive changes) {
        validate(changes);
        Drive current = findById(id);
        current.setCompany(changes.getCompany());
        current.setRole(changes.getRole());
        current.setPackageName(changes.getPackageName());
        current.setLocation(changes.getLocation());
        current.setDeadline(changes.getDeadline());
        current.setDescription(changes.getDescription());
        current.setEligibility(changes.getEligibility());
        current.setActive(changes.isActive());
        return driveRepository.save(current);
    }

    public void deleteDrive(String id) {
        Drive current = findById(id);
        driveRepository.delete(current);
    }

    private Drive findById(String id) {
        return driveRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Placement drive not found"
                ));
    }

    private void validate(Drive drive) {
        if (drive == null
                || drive.getCompany() == null || drive.getCompany().isBlank()
                || drive.getRole() == null || drive.getRole().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Company and role are required"
            );
        }
    }
}