package com.devpilot.ai.service;

import com.devpilot.analysis.service.AnalysisService;
import com.devpilot.project.service.ProjectService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class AIService {

    private static final Logger log = LoggerFactory.getLogger(AIService.class);

    private final ProjectService projectService;
    private final AnalysisService analysisService;

    public AIService(ProjectService projectService, AnalysisService analysisService) {
        this.projectService = projectService;
        this.analysisService = analysisService;
    }

    public Map<String, Object> queryAssistant(Long projectId, String prompt, String componentId) {
        projectService.getEntity(projectId); // ownership check

        Map<String, Object> req = new HashMap<>();
        req.put("project_id", String.valueOf(projectId));
        req.put("prompt", prompt);
        req.put("selected_component_id", componentId != null ? componentId : "");

        try {
            return analysisService.callEngine(projectId, "/assistant", req);
        } catch (Exception e) {
            log.error("AI Assistant invocation failed: {}", e.getMessage());
            return Map.of(
                    "response", "Grounded AI reasoning could not connect to analysis worker: " + e.getMessage(),
                    "grounded_evidence", List.of(),
                    "suggested_actions", List.of("Verify that analysis-service is running on port 8000")
            );
        }
    }
}
