package com.devpilot.project.model;

import com.devpilot.auth.model.User;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "projects")
public class Project {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "repository_url")
    private String repositoryUrl;

    @Column(name = "primary_language")
    private String primaryLanguage;

    @Column(name = "total_files")
    private Integer totalFiles;

    @Column(name = "total_components")
    private Integer totalComponents;

    @Column(name = "total_dependencies")
    private Integer totalDependencies;

    @Column(name = "health_score")
    private Integer healthScore;

    @Column(name = "local_storage_path")
    private String localStoragePath;

    @Column(name = "analysis_status", length = 50)
    private String analysisStatus = "IDLE"; // IDLE, ANALYZING, COMPLETED, FAILED

    @Column(name = "last_analyzed_at")
    private LocalDateTime lastAnalyzedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id")
    private User owner;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public Project() {}

    public Project(Long id, String name, String description, String repositoryUrl, String primaryLanguage,
                   Integer totalFiles, Integer totalComponents, Integer totalDependencies, Integer healthScore,
                   String localStoragePath, String analysisStatus, LocalDateTime lastAnalyzedAt, User owner) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.repositoryUrl = repositoryUrl;
        this.primaryLanguage = primaryLanguage;
        this.totalFiles = totalFiles != null ? totalFiles : 0;
        this.totalComponents = totalComponents != null ? totalComponents : 0;
        this.totalDependencies = totalDependencies != null ? totalDependencies : 0;
        this.healthScore = healthScore != null ? healthScore : 0;
        this.localStoragePath = localStoragePath;
        this.analysisStatus = analysisStatus != null ? analysisStatus : "IDLE";
        this.lastAnalyzedAt = lastAnalyzedAt;
        this.owner = owner;
    }

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.healthScore == null) this.healthScore = 0;
        if (this.totalFiles == null) this.totalFiles = 0;
        if (this.totalComponents == null) this.totalComponents = 0;
        if (this.totalDependencies == null) this.totalDependencies = 0;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getRepositoryUrl() { return repositoryUrl; }
    public void setRepositoryUrl(String repositoryUrl) { this.repositoryUrl = repositoryUrl; }

    public String getPrimaryLanguage() { return primaryLanguage; }
    public void setPrimaryLanguage(String primaryLanguage) { this.primaryLanguage = primaryLanguage; }

    public Integer getTotalFiles() { return totalFiles; }
    public void setTotalFiles(Integer totalFiles) { this.totalFiles = totalFiles; }

    public Integer getTotalComponents() { return totalComponents; }
    public void setTotalComponents(Integer totalComponents) { this.totalComponents = totalComponents; }

    public Integer getTotalDependencies() { return totalDependencies; }
    public void setTotalDependencies(Integer totalDependencies) { this.totalDependencies = totalDependencies; }

    public Integer getHealthScore() { return healthScore; }
    public void setHealthScore(Integer healthScore) { this.healthScore = healthScore; }

    public String getLocalStoragePath() { return localStoragePath; }
    public void setLocalStoragePath(String localStoragePath) { this.localStoragePath = localStoragePath; }

    public String getAnalysisStatus() { return analysisStatus; }
    public void setAnalysisStatus(String analysisStatus) { this.analysisStatus = analysisStatus; }

    public LocalDateTime getLastAnalyzedAt() { return lastAnalyzedAt; }
    public void setLastAnalyzedAt(LocalDateTime lastAnalyzedAt) { this.lastAnalyzedAt = lastAnalyzedAt; }

    public User getOwner() { return owner; }
    public void setOwner(User owner) { this.owner = owner; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private Long id;
        private String name;
        private String description;
        private String repositoryUrl;
        private String primaryLanguage;
        private Integer totalFiles = 0;
        private Integer totalComponents = 0;
        private Integer totalDependencies = 0;
        private Integer healthScore = 0;
        private String localStoragePath;
        private String analysisStatus = "IDLE";
        private LocalDateTime lastAnalyzedAt;
        private User owner;

        public Builder id(Long id) { this.id = id; return this; }
        public Builder name(String n) { this.name = n; return this; }
        public Builder description(String d) { this.description = d; return this; }
        public Builder repositoryUrl(String u) { this.repositoryUrl = u; return this; }
        public Builder primaryLanguage(String p) { this.primaryLanguage = p; return this; }
        public Builder totalFiles(Integer tf) { this.totalFiles = tf; return this; }
        public Builder totalComponents(Integer tc) { this.totalComponents = tc; return this; }
        public Builder totalDependencies(Integer td) { this.totalDependencies = td; return this; }
        public Builder healthScore(Integer hs) { this.healthScore = hs; return this; }
        public Builder localStoragePath(String path) { this.localStoragePath = path; return this; }
        public Builder analysisStatus(String s) { this.analysisStatus = s; return this; }
        public Builder lastAnalyzedAt(LocalDateTime t) { this.lastAnalyzedAt = t; return this; }
        public Builder owner(User o) { this.owner = o; return this; }

        public Project build() {
            return new Project(id, name, description, repositoryUrl, primaryLanguage,
                    totalFiles, totalComponents, totalDependencies, healthScore,
                    localStoragePath, analysisStatus, lastAnalyzedAt, owner);
        }
    }
}
