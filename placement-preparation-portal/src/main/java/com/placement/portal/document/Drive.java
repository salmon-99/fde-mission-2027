package com.placement.portal.document;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "drives")
public class Drive {

    @Id
    private String id;

    private String company;
    private String role;
    private String packageName;
    private String location;
    private String deadline;
    private String description;
    private String eligibility;
    private boolean active;

    public Drive() {
    }

    public Drive(
            String company,
            String role,
            String packageName,
            String location,
            String deadline,
            String description,
            String eligibility,
            boolean active
    ) {
        this.company = company;
        this.role = role;
        this.packageName = packageName;
        this.location = location;
        this.deadline = deadline;
        this.description = description;
        this.eligibility = eligibility;
        this.active = active;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getCompany() { return company; }
    public void setCompany(String company) { this.company = company; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getPackageName() { return packageName; }
    public void setPackageName(String packageName) {
        this.packageName = packageName;
    }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getDeadline() { return deadline; }
    public void setDeadline(String deadline) { this.deadline = deadline; }

    public String getDescription() { return description; }
    public void setDescription(String description) {
        this.description = description;
    }

    public String getEligibility() { return eligibility; }
    public void setEligibility(String eligibility) {
        this.eligibility = eligibility;
    }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}