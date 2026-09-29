package com.devpilot.reports.controller;

import com.devpilot.reports.service.ReportService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/projects/{id}")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @PostMapping("/reports")
    public ResponseEntity<?> generateReport(@PathVariable Long id) {
        Map<String, Object> report = reportService.generateExecutiveReport(id);
        return ResponseEntity.ok(report);
    }
}
