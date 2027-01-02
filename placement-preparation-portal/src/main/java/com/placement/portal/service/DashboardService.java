package com.placement.portal.service;

import com.placement.portal.document.Dashboard;
import com.placement.portal.document.RoadmapMilestone;
import com.placement.portal.repository.DashboardRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Service
public class DashboardService {

    private static final String DEMO_STUDENT_ID = "demo-student";

    private final DashboardRepository dashboardRepository;

    public DashboardService(DashboardRepository dashboardRepository) {
        this.dashboardRepository = dashboardRepository;
    }

    public Dashboard getDashboard() {
        return dashboardRepository.findByStudentId(DEMO_STUDENT_ID)
                .orElseGet(this::createDemoDashboard);
    }

    public List<RoadmapMilestone> getRoadmap() {
        return List.of();
    }

    public Dashboard addActivity(String text) {
        Dashboard dashboard = getDashboard();

        dashboard.getActivities().add(
                0,
                new Dashboard.ActivityItem(text.trim(), Instant.now())
        );

        if (dashboard.getActivities().size() > 10) {
            dashboard.setActivities(
                    new ArrayList<>(dashboard.getActivities().subList(0, 10))
            );
        }

        return dashboardRepository.save(dashboard);
    }

    public Dashboard solveProblem() {
        Dashboard dashboard = getDashboard();

        dashboard.getProblemsSolved().setCompleted(
                dashboard.getProblemsSolved().getCompleted() + 1
        );
        dashboard.setXp(dashboard.getXp() + 20);
        dashboard.setStreak(dashboard.getStreak() + 1);

        addActivityTo(dashboard, "Solved a coding problem");

        return dashboardRepository.save(dashboard);
    }

    public Dashboard applyToFeaturedDrive() {
        Dashboard dashboard = getDashboard();
        Dashboard.FeaturedDrive drive = dashboard.getFeaturedDrive();

        dashboard.setDrivesApplied(dashboard.getDrivesApplied() + 1);

        String activityText = "Applied to " + drive.getCompany()
                + " — " + drive.getRole()
                + " (" + drive.getPackageName() + ")";

        addActivityTo(dashboard, activityText);

        return dashboardRepository.save(dashboard);
    }

    private Dashboard createDemoDashboard() {
        Dashboard dashboard = new Dashboard();

        dashboard.setStudentId(DEMO_STUDENT_ID);
        dashboard.setCourseProgress(new Dashboard.ProgressCount(5, 10));
        dashboard.setProblemsSolved(new Dashboard.ProgressCount(2, 5));
        dashboard.setAttendance(new Dashboard.ProgressCount(3, 4));
        dashboard.setDrivesApplied(1);
        dashboard.setXp(240);
        dashboard.setStreak(4);

        dashboard.setFeaturedDrive(
                new Dashboard.FeaturedDrive(
                        "Infosys",
                        "Systems Engineer Specialist",
                        "9.5 LPA",
                        "2026-12-28",
                        "CGPA >= 7.0, No active backlogs"
                )
        );

        dashboard.setActivities(new ArrayList<>(List.of(
                new Dashboard.ActivityItem(
                        "Applied to Infosys — Systems Engineer Specialist (9.5 LPA)",
                        Instant.now()
                ),
                new Dashboard.ActivityItem(
                        "Solved “Valid Parentheses” in Java",
                        Instant.now().minusSeconds(86_400)
                ),
                new Dashboard.ActivityItem(
                        "Completed milestone “Revise SQL Joins, Subqueries & Normalization”",
                        Instant.now().minusSeconds(172_800)
                )
        )));

        dashboard.setHeatmap(List.of(
                3, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 0, 3, 1,
                2, 3, 2, 1, 3, 0, 2, 1, 3, 2, 1, 0, 3, 1
        ));

        return dashboardRepository.save(dashboard);
    }

    private void addActivityTo(Dashboard dashboard, String text) {
        dashboard.getActivities().add(
                0,
                new Dashboard.ActivityItem(text, Instant.now())
        );
    }
}