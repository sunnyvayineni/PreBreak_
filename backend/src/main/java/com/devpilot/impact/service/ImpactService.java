package com.devpilot.impact.service;

import com.devpilot.analysis.service.AnalysisService;
import com.devpilot.project.service.ProjectService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
public class ImpactService {

    private static final Logger log = LoggerFactory.getLogger(ImpactService.class);

    private final ProjectService projectService;
    private final AnalysisService analysisService;

    public ImpactService(ProjectService projectService, AnalysisService analysisService) {
        this.projectService = projectService;
        this.analysisService = analysisService;
    }

    public Map<String, Object> analyzeComponentImpact(Long projectId, String componentId, String componentName, String filePath) {
        projectService.getEntity(projectId); // ownership check

        Map<String, Object> req = new HashMap<>();
        req.put("project_id", String.valueOf(projectId));
        req.put("component_id", componentId != null ? componentId : "");
        req.put("component_name", componentName != null ? componentName : "");
        req.put("file_path", filePath != null ? filePath : "");

        try {
            return analysisService.callEngine(projectId, "/impact-analysis", req);
        } catch (Exception e) {
            log.error("Impact analysis failed for project {}: {}", projectId, e.getMessage());
            throw new RuntimeException("Impact analysis engine error: " + e.getMessage());
        }
    }
}
