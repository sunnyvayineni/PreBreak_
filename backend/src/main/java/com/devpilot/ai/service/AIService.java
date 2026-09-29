package com.devpilot.ai.service;

import com.devpilot.project.model.Project;
import com.devpilot.project.service.ProjectService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class AIService {

    private static final Logger log = LoggerFactory.getLogger(AIService.class);

    private final ProjectService projectService;
    private final RestTemplate restTemplate = new RestTemplate();

    public AIService(ProjectService projectService) {
        this.projectService = projectService;
    }

    @Value("${app.services.analysis-url:http://localhost:8000}")
    private String analysisServiceUrl;

    public Map<String, Object> queryAssistant(Long projectId, String prompt, String componentId) {
        Project project = projectService.getEntity(projectId);

        Map<String, Object> req = new HashMap<>();
        req.put("project_id", String.valueOf(projectId));
        req.put("prompt", prompt);
        req.put("selected_component_id", componentId != null ? componentId : "");

        try {
            ResponseEntity<Map> response = restTemplate.postForEntity(
                    analysisServiceUrl + "/assistant",
                    req,
                    Map.class
            );
            return response.getBody();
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
