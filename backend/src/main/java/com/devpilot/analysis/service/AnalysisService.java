package com.devpilot.analysis.service;

import com.devpilot.project.model.Project;
import com.devpilot.project.repository.ProjectRepository;
import com.devpilot.project.service.ProjectService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.io.*;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.util.*;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

@Service
public class AnalysisService {

    private static final Logger log = LoggerFactory.getLogger(AnalysisService.class);

    private final ProjectService projectService;
    private final ProjectRepository projectRepository;
    private final RestTemplate restTemplate = new RestTemplate();

    public AnalysisService(ProjectService projectService, ProjectRepository projectRepository) {
        this.projectService = projectService;
        this.projectRepository = projectRepository;
    }

    @Value("${app.services.analysis-url:http://localhost:8000}")
    private String analysisServiceUrl;

    // Cache latest graph & findings in memory for instantaneous navigation
    private final Map<Long, Map<String, Object>> projectAnalysisCache = new HashMap<>();

    @Transactional
    public Map<String, Object> uploadAndExtractZip(Long projectId, MultipartFile file) throws IOException {
        Project project = projectService.getEntity(projectId);
        String targetDir = project.getLocalStoragePath();

        // 1. Safe ZIP extraction with Zip-Slip attack prevention
        Path targetPath = Paths.get(targetDir).toAbsolutePath().normalize();
        Files.createDirectories(targetPath);

        try (ZipInputStream zis = new ZipInputStream(file.getInputStream())) {
            ZipEntry entry;
            while ((entry = zis.getNextEntry()) != null) {
                Path resolvedPath = targetPath.resolve(entry.getName()).normalize();
                if (!resolvedPath.startsWith(targetPath)) {
                    throw new SecurityException("Zip Slip security violation: " + entry.getName());
                }

                if (entry.isDirectory()) {
                    Files.createDirectories(resolvedPath);
                } else {
                    Files.createDirectories(resolvedPath.getParent());
                    Files.copy(zis, resolvedPath, StandardCopyOption.REPLACE_EXISTING);
                }
                zis.closeEntry();
            }
        }

        // 2. Trigger analysis immediately after extraction
        return triggerAnalysis(projectId);
    }

    @Transactional
    public Map<String, Object> triggerAnalysis(Long projectId) {
        Project project = projectService.getEntity(projectId);
        String projectPath = project.getLocalStoragePath();

        project.setAnalysisStatus("ANALYZING");
        projectRepository.save(project);

        try {
            Map<String, Object> req = Map.of(
                    "project_id", String.valueOf(projectId),
                    "project_path", projectPath,
                    "project_name", project.getName()
            );

            ResponseEntity<Map> response = restTemplate.postForEntity(
                    analysisServiceUrl + "/analyze",
                    req,
                    Map.class
            );

            Map<String, Object> analysisResult = response.getBody();
            if (analysisResult != null) {
                projectAnalysisCache.put(projectId, analysisResult);

                // Update Project Entity with health scores & counts
                project.setPrimaryLanguage((String) analysisResult.getOrDefault("primary_language", "Unknown"));
                project.setTotalFiles((Integer) analysisResult.getOrDefault("total_files", 0));
                project.setTotalComponents((Integer) analysisResult.getOrDefault("total_components", 0));
                project.setTotalDependencies((Integer) analysisResult.getOrDefault("total_dependencies", 0));

                Map health = (Map) analysisResult.get("health");
                if (health != null) {
                    project.setHealthScore((Integer) health.getOrDefault("overall_score", 70));
                }

                project.setAnalysisStatus("COMPLETED");
                project.setLastAnalyzedAt(LocalDateTime.now());
                projectRepository.save(project);

                return analysisResult;
            }
        } catch (Exception e) {
            log.error("Analysis service call failed: {}", e.getMessage());
            project.setAnalysisStatus("FAILED");
            projectRepository.save(project);
            throw new RuntimeException("Analysis engine invocation error: " + e.getMessage());
        }

        throw new RuntimeException("Empty response from analysis engine");
    }

    public Map<String, Object> getLatestAnalysis(Long projectId) {
        Project project = projectService.getEntity(projectId);
        Map<String, Object> cached = projectAnalysisCache.get(projectId);
        if (cached != null) {
            return cached;
        }

        // If not cached in memory, trigger a live analysis run
        return triggerAnalysis(projectId);
    }
}
