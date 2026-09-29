package com.devpilot.reports.service;

import com.devpilot.analysis.service.AnalysisService;
import com.devpilot.project.model.Project;
import com.devpilot.project.service.ProjectService;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@Service
public class ReportService {

    private final ProjectService projectService;
    private final AnalysisService analysisService;

    public ReportService(ProjectService projectService, AnalysisService analysisService) {
        this.projectService = projectService;
        this.analysisService = analysisService;
    }

    public Map<String, Object> generateExecutiveReport(Long projectId) {
        Project project = projectService.getEntity(projectId);
        Map<String, Object> analysis = analysisService.getLatestAnalysis(projectId);

        Map health = (Map) analysis.getOrDefault("health", Map.of());
        List findings = (List) analysis.getOrDefault("findings", List.of());
        List nodes = (List) analysis.getOrDefault("nodes", List.of());
        List edges = (List) analysis.getOrDefault("edges", List.of());

        StringBuilder markdown = new StringBuilder();
        markdown.append("# DevPilot Engineering Report: ").append(project.getName()).append("\n\n");
        markdown.append("> **Generated on:** ").append(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"))).append("\n\n");
        markdown.append("## 1. Executive Summary\n\n");
        markdown.append(health.getOrDefault("summary", "Complete project architectural evaluation.")).append("\n\n");

        markdown.append("## 2. Engineering Health Breakdown\n\n");
        markdown.append("| Dimension | Score (0-100) |\n| :--- | :---: |\n");
        markdown.append("| **Overall Health** | ").append(health.getOrDefault("overall_score", 0)).append(" |\n");
        markdown.append("| **Architecture & Modularity** | ").append(health.getOrDefault("architecture", 0)).append(" |\n");
        markdown.append("| **Code Quality** | ").append(health.getOrDefault("code_quality", 0)).append(" |\n");
        markdown.append("| **Static Security** | ").append(health.getOrDefault("security", 0)).append(" |\n");
        markdown.append("| **Test Intelligence** | ").append(health.getOrDefault("testing", 0)).append(" |\n");
        markdown.append("| **Performance Profile** | ").append(health.getOrDefault("performance", 0)).append(" |\n\n");

        markdown.append("## 3. Codebase Metrics\n\n");
        markdown.append("- **Total Files Scanned:** ").append(project.getTotalFiles()).append("\n");
        markdown.append("- **Total AST Symbols / Components:** ").append(project.getTotalComponents()).append("\n");
        markdown.append("- **Graph Dependencies Mapped:** ").append(project.getTotalDependencies()).append("\n");
        markdown.append("- **Total Findings Detected:** ").append(findings.size()).append("\n\n");

        markdown.append("## 4. Key Findings & Remediation\n\n");
        for (int i = 0; i < Math.min(findings.size(), 10); i++) {
            Map f = (Map) findings.get(i);
            markdown.append("### [").append(f.get("severity")).append("] ").append(f.get("title")).append("\n");
            markdown.append("- **Location:** `").append(f.get("file_path")).append(":").append(f.get("line_number")).append("`\n");
            markdown.append("- **Evidence:** ").append(f.get("evidence")).append("\n");
            markdown.append("- **Remediation:** ").append(f.get("remediation")).append("\n\n");
        }

        return Map.of(
                "project_id", projectId,
                "project_name", project.getName(),
                "generated_at", LocalDateTime.now().toString(),
                "health", health,
                "total_findings", findings.size(),
                "report_markdown", markdown.toString()
        );
    }
}
