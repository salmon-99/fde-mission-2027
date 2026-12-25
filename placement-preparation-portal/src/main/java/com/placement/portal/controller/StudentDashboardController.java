package com.placement.portal.controller;

import com.placement.portal.document.Dashboard;
import com.placement.portal.document.RoadmapMilestone;
import com.placement.portal.service.DashboardService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/student")
public class StudentDashboardController {

    private final DashboardService dashboardService;

    public StudentDashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/dashboard")
    public Dashboard getDashboard() {
        return dashboardService.getDashboard();
    }

    @GetMapping("/roadmap")
    public List<RoadmapMilestone> getRoadmap() {
        return dashboardService.getRoadmap();
    }

    @PostMapping("/activity")
    public Dashboard addActivity(@Valid @RequestBody ActivityRequest request) {
        return dashboardService.addActivity(request.text());
    }

    @PostMapping("/solve")
    public Dashboard solveProblem() {
        return dashboardService.solveProblem();
    }

    @PostMapping("/apply")
    public Dashboard applyToFeaturedDrive() {
        return dashboardService.applyToFeaturedDrive();
    }

    public record ActivityRequest(
            @NotBlank(message = "Activity text is required")
            String text
    ) {}
}