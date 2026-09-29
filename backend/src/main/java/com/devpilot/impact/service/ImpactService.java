package com.devpilot.impact.service;

import com.devpilot.project.model.Project;
import com.devpilot.project.service.ProjectService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.Map;

@Service
public class ImpactService {

    private static final Logger log = LoggerFactory.getLogger(ImpactService.class);

    private final ProjectService projectService;
    private final RestTemplate restTemplate = new RestTemplate();

    public ImpactService(ProjectService projectService) {
        this.projectService = projectService;
    }

    @Value("${app.services.analysis-url:http://localhost:8000}")
    private String analysisServiceUrl;

    public Map<String, Object> analyzeComponentImpact(Long projectId, String componentId, String componentName, String filePath) {
        Project project = projectService.getEntity(projectId);

        Map<String, Object> req = new HashMap<>();
        req.put("project_id", String.valueOf(projectId));
        req.put("component_id", componentId != null ? componentId : "");
        req.put("component_name", componentName != null ? componentName : "");
        req.put("file_path", filePath != null ? filePath : "");

        try {
            ResponseEntity<Map> response = restTemplate.postForEntity(
                    analysisServiceUrl + "/impact-analysis",
                    req,
                    Map.class
            );
            return response.getBody();
        } catch (Exception e) {
            log.error("Impact analysis failed for project {}: {}", projectId, e.getMessage());
            throw new RuntimeException("Impact analysis engine error: " + e.getMessage());
        }
    }
}
