package com.devpilot.ai.controller;

import com.devpilot.ai.service.AIService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/projects/{id}")
public class AIController {

    private final AIService aiService;

    public AIController(AIService aiService) {
        this.aiService = aiService;
    }

    public static class AIQueryRequest {
        private String prompt;
        private String componentId;

        public AIQueryRequest() {}
        public AIQueryRequest(String prompt, String componentId) {
            this.prompt = prompt;
            this.componentId = componentId;
        }

        public String getPrompt() { return prompt; }
        public void setPrompt(String prompt) { this.prompt = prompt; }

        public String getComponentId() { return componentId; }
        public void setComponentId(String componentId) { this.componentId = componentId; }
    }

    @PostMapping("/assistant")
    public ResponseEntity<?> askAssistant(
            @PathVariable Long id,
            @RequestBody AIQueryRequest request) {
        Map<String, Object> result = aiService.queryAssistant(id, request.getPrompt(), request.getComponentId());
        return ResponseEntity.ok(result);
    }
}
