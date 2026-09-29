package com.devpilot.project.dto;

import java.time.LocalDateTime;

public class ProjectDto {

    public static class CreateProjectRequest {
        private String name;
        private String description;
        private String repositoryUrl;

        public CreateProjectRequest() {}
        public CreateProjectRequest(String name, String description, String repositoryUrl) {
            this.name = name;
            this.description = description;
            this.repositoryUrl = repositoryUrl;
        }

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }

        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }

        public String getRepositoryUrl() { return repositoryUrl; }
        public void setRepositoryUrl(String repositoryUrl) { this.repositoryUrl = repositoryUrl; }
    }

    public static class ProjectResponse {
        private Long id;
        private String name;
        private String description;
        private String repositoryUrl;
        private String primaryLanguage;
        private Integer totalFiles;
        private Integer totalComponents;
        private Integer totalDependencies;
        private Integer healthScore;
        private String analysisStatus;
        private LocalDateTime lastAnalyzedAt;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;

        public ProjectResponse() {}

        public ProjectResponse(Long id, String name, String description, String repositoryUrl,
                               String primaryLanguage, Integer totalFiles, Integer totalComponents,
                               Integer totalDependencies, Integer healthScore, String analysisStatus,
                               LocalDateTime lastAnalyzedAt, LocalDateTime createdAt, LocalDateTime updatedAt) {
            this.id = id;
            this.name = name;
            this.description = description;
            this.repositoryUrl = repositoryUrl;
            this.primaryLanguage = primaryLanguage;
            this.totalFiles = totalFiles;
            this.totalComponents = totalComponents;
            this.totalDependencies = totalDependencies;
            this.healthScore = healthScore;
            this.analysisStatus = analysisStatus;
            this.lastAnalyzedAt = lastAnalyzedAt;
            this.createdAt = createdAt;
            this.updatedAt = updatedAt;
        }

        public Long getId() { return id; }
        public String getName() { return name; }
        public String getDescription() { return description; }
        public String getRepositoryUrl() { return repositoryUrl; }
        public String getPrimaryLanguage() { return primaryLanguage; }
        public Integer getTotalFiles() { return totalFiles; }
        public Integer getTotalComponents() { return totalComponents; }
        public Integer getTotalDependencies() { return totalDependencies; }
        public Integer getHealthScore() { return healthScore; }
        public String getAnalysisStatus() { return analysisStatus; }
        public LocalDateTime getLastAnalyzedAt() { return lastAnalyzedAt; }
        public LocalDateTime getCreatedAt() { return createdAt; }
        public LocalDateTime getUpdatedAt() { return updatedAt; }

        public static Builder builder() { return new Builder(); }

        public static class Builder {
            private Long id;
            private String name;
            private String description;
            private String repositoryUrl;
            private String primaryLanguage;
            private Integer totalFiles;
            private Integer totalComponents;
            private Integer totalDependencies;
            private Integer healthScore;
            private String analysisStatus;
            private LocalDateTime lastAnalyzedAt;
            private LocalDateTime createdAt;
            private LocalDateTime updatedAt;

            public Builder id(Long id) { this.id = id; return this; }
            public Builder name(String n) { this.name = n; return this; }
            public Builder description(String d) { this.description = d; return this; }
            public Builder repositoryUrl(String r) { this.repositoryUrl = r; return this; }
            public Builder primaryLanguage(String p) { this.primaryLanguage = p; return this; }
            public Builder totalFiles(Integer tf) { this.totalFiles = tf; return this; }
            public Builder totalComponents(Integer tc) { this.totalComponents = tc; return this; }
            public Builder totalDependencies(Integer td) { this.totalDependencies = td; return this; }
            public Builder healthScore(Integer hs) { this.healthScore = hs; return this; }
            public Builder analysisStatus(String s) { this.analysisStatus = s; return this; }
            public Builder lastAnalyzedAt(LocalDateTime t) { this.lastAnalyzedAt = t; return this; }
            public Builder createdAt(LocalDateTime c) { this.createdAt = c; return this; }
            public Builder updatedAt(LocalDateTime u) { this.updatedAt = u; return this; }

            public ProjectResponse build() {
                return new ProjectResponse(id, name, description, repositoryUrl, primaryLanguage,
                        totalFiles, totalComponents, totalDependencies, healthScore,
                        analysisStatus, lastAnalyzedAt, createdAt, updatedAt);
            }
        }
    }
}
