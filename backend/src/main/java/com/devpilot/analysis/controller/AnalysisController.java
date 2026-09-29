package com.devpilot.analysis.controller;

import com.devpilot.analysis.service.AnalysisService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/projects/{id}")
public class AnalysisController {

    private final AnalysisService analysisService;

    public AnalysisController(AnalysisService analysisService) {
        this.analysisService = analysisService;
    }

    @PostMapping("/upload")
    public ResponseEntity<?> uploadZip(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file) {
        try {
            Map<String, Object> result = analysisService.uploadAndExtractZip(id, file);
            return ResponseEntity.ok(result);
        } catch (IOException | SecurityException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/analyze")
    public ResponseEntity<?> analyze(@PathVariable Long id) {
        try {
            Map<String, Object> result = analysisService.triggerAnalysis(id);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/architecture")
    public ResponseEntity<?> getArchitecture(@PathVariable Long id) {
        try {
            Map<String, Object> result = analysisService.getLatestAnalysis(id);
            return ResponseEntity.ok(Map.of(
                    "nodes", result.getOrDefault("nodes", List.of()),
                    "edges", result.getOrDefault("edges", List.of()),
                    "detected_technologies", result.getOrDefault("detected_technologies", List.of()),
                    "frameworks", result.getOrDefault("frameworks", List.of())
            ));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/health")
    public ResponseEntity<?> getHealth(@PathVariable Long id) {
        try {
            Map<String, Object> result = analysisService.getLatestAnalysis(id);
            return ResponseEntity.ok(result.getOrDefault("health", Map.of()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/findings")
    public ResponseEntity<?> getFindings(@PathVariable Long id) {
        try {
            Map<String, Object> result = analysisService.getLatestAnalysis(id);
            return ResponseEntity.ok(result.getOrDefault("findings", List.of()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }
}
