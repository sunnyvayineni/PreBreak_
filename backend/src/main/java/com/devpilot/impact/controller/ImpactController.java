package com.devpilot.impact.controller;

import com.devpilot.impact.service.ImpactService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/projects/{id}")
public class ImpactController {

    private final ImpactService impactService;

    public ImpactController(ImpactService impactService) {
        this.impactService = impactService;
    }

    public static class ImpactAnalysisRequestDto {
        private String componentId;
        private String componentName;
        private String filePath;

        public ImpactAnalysisRequestDto() {}

        public String getComponentId() { return componentId; }
        public void setComponentId(String componentId) { this.componentId = componentId; }

        public String getComponentName() { return componentName; }
        public void setComponentName(String componentName) { this.componentName = componentName; }

        public String getFilePath() { return filePath; }
        public void setFilePath(String filePath) { this.filePath = filePath; }
    }

    @PostMapping("/impact-analysis")
    public ResponseEntity<?> analyzeImpact(
            @PathVariable Long id,
            @RequestBody(required = false) ImpactAnalysisRequestDto request) {
        try {
            String componentId = request != null ? request.getComponentId() : null;
            String componentName = request != null ? request.getComponentName() : null;
            String filePath = request != null ? request.getFilePath() : null;

            Map<String, Object> result = impactService.analyzeComponentImpact(id, componentId, componentName, filePath);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
