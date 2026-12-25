package com.placement.portal.controller;

import com.placement.portal.document.RoadmapMilestone;
import com.placement.portal.service.DashboardService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/student")
public class StudentDashboardController {

    private final DashboardService dashboardService;

    public StudentDashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/roadmap")
    @PreAuthorize("hasAnyRole('STUDENT', 'ADMIN')")
    public List<RoadmapMilestone> getRoadmap() {
        return dashboardService.getRoadmap();
    }
}