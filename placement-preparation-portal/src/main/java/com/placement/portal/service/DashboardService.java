package com.placement.portal.service;

import com.placement.portal.document.RoadmapMilestone;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class DashboardService {

    public List<RoadmapMilestone> getRoadmap() {
        return List.of(
                new RoadmapMilestone(
                        "foundation",
                        "Build your programming foundation",
                        "Revise one programming language, data types, control flow, functions, and object-oriented programming.",
                        "Technical skills",
                        "2–3 weeks",
                        false
                ),
                new RoadmapMilestone(
                        "dsa",
                        "Practice data structures and algorithms",
                        "Work through arrays, strings, linked lists, stacks, queues, trees, searching, sorting, and basic dynamic programming.",
                        "Problem solving",
                        "4–6 weeks",
                        false
                ),
                new RoadmapMilestone(
                        "sql",
                        "Strengthen SQL and database concepts",
                        "Practice joins, grouping, subqueries, normalization, indexes, and relational database fundamentals.",
                        "Core computer science",
                        "1–2 weeks",
                        false
                ),
                new RoadmapMilestone(
                        "projects",
                        "Prepare two explainable projects",
                        "Document the problem, your architecture, the technologies, your contribution, and important trade-offs for each project.",
                        "Projects",
                        "2–3 weeks",
                        false
                ),
                new RoadmapMilestone(
                        "resume",
                        "Prepare your resume and application profile",
                        "Write concise project and experience descriptions, check links, and tailor your resume to each role.",
                        "Career preparation",
                        "1 week",
                        false
                ),
                new RoadmapMilestone(
                        "interview",
                        "Practice technical and behavioral interviews",
                        "Rehearse coding explanations, CS fundamentals, project walkthroughs, and structured behavioral answers.",
                        "Interview preparation",
                        "Ongoing",
                        false
                )
        );
    }
}