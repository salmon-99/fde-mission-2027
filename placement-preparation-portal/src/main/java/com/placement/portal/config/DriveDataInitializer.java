package com.placement.portal.config;

import com.placement.portal.document.Drive;
import com.placement.portal.repository.DriveRepository;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class DriveDataInitializer implements CommandLineRunner {

    private final DriveRepository driveRepository;
    private final boolean seedSampleDrives;

    public DriveDataInitializer(
            DriveRepository driveRepository,
            @Value("${app.drives.seed-sample-data:false}") boolean seedSampleDrives) {
        this.driveRepository = driveRepository;
        this.seedSampleDrives = seedSampleDrives;
    }

    @Override
    public void run(String... args) {
        // Sample company drives are disabled by default so demo opportunities
        // are never presented as current employer openings.
        if (!seedSampleDrives || driveRepository.count() != 0) {
            return;
        }

        driveRepository.saveAll(List.of(
                new Drive(
                        "Infosys",
                        "Systems Engineer Specialist",
                        "9.5 LPA",
                        "Bengaluru",
                        "2026-12-28",
                        "Sample record for local testing only.",
                        "Sample eligibility text; verify before use.",
                        true
                ),
                new Drive(
                        "TCS",
                        "Assistant System Engineer",
                        "7.0 LPA",
                        "Ahmedabad",
                        "2027-01-15",
                        "Sample record for local testing only.",
                        "Sample eligibility text; verify before use.",
                        true
                ),
                new Drive(
                        "Wipro",
                        "Project Engineer",
                        "6.5 LPA",
                        "Pune",
                        "2027-01-22",
                        "Sample record for local testing only.",
                        "Sample eligibility text; verify before use.",
                        true
                )
        ));
    }
}