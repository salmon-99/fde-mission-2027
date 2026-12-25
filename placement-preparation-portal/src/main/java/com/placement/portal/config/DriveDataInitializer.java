package com.placement.portal.config;

import com.placement.portal.document.Drive;
import com.placement.portal.repository.DriveRepository;
import java.util.List;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class DriveDataInitializer implements CommandLineRunner {

    private final DriveRepository driveRepository;

    public DriveDataInitializer(DriveRepository driveRepository) {
        this.driveRepository = driveRepository;
    }

    @Override
    public void run(String... args) {
        if (driveRepository.count() == 0) {
            driveRepository.saveAll(List.of(
                    new Drive(
                            "Infosys",
                            "Systems Engineer Specialist",
                            "9.5 LPA",
                            "Bengaluru",
                            "2026-12-28",
                            "Develop and support software systems for enterprise clients.",
                            "CGPA >= 7.0, no active backlogs",
                            true
                    ),
                    new Drive(
                            "TCS",
                            "Assistant System Engineer",
                            "7.0 LPA",
                            "Ahmedabad",
                            "2027-01-15",
                            "Work with development teams on business software solutions.",
                            "Eligible graduating students; no active backlogs",
                            true
                    ),
                    new Drive(
                            "Wipro",
                            "Project Engineer",
                            "6.5 LPA",
                            "Pune",
                            "2027-01-22",
                            "Build, test, and maintain software applications.",
                            "CGPA >= 6.5",
                            true
                    )
            ));
        }
    }
}
