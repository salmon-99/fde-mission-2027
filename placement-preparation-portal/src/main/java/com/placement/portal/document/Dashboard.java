package com.placement.portal.document;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "student_dashboards")
public class Dashboard {

    @Id
    private String id;

    @Indexed(unique = true)
    private String studentId;

    private ProgressCount courseProgress = new ProgressCount();
    private ProgressCount problemsSolved = new ProgressCount();
    private ProgressCount attendance = new ProgressCount();

    private int drivesApplied;
    private int xp;
    private int streak;

    private FeaturedDrive featuredDrive;
    private ProblemOfDay problemOfDay;

    private List<ActivityItem> activities = new ArrayList<>();
    private List<Integer> heatmap = new ArrayList<>();

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProgressCount {
        private int completed;
        private int total;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FeaturedDrive {
        private String company;
        private String role;

        @JsonProperty("package")
        private String packageName;

        private String deadline;
        private String eligibility;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProblemOfDay {
        private String title;
        private String topic;
        private String difficulty;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ActivityItem {
        private String text;
        private Instant date;
    }
}