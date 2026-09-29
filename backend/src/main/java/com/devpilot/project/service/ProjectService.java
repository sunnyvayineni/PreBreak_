package com.devpilot.project.service;

import com.devpilot.auth.model.User;
import com.devpilot.auth.repository.UserRepository;
import com.devpilot.project.dto.ProjectDto.*;
import com.devpilot.project.model.Project;
import com.devpilot.project.repository.ProjectRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;

    public ProjectService(ProjectRepository projectRepository, UserRepository userRepository) {
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
    }

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalStateException("User not found in context"));
    }

    public List<ProjectResponse> getProjects() {
        User user = getCurrentUser();
        return projectRepository.findAllByOwnerOrderByUpdatedAtDesc(user)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public ProjectResponse getProjectById(Long id) {
        User user = getCurrentUser();
        Project project = projectRepository.findByIdAndOwner(id, user)
                .orElseThrow(() -> new IllegalArgumentException("Project not found: " + id));
        return mapToResponse(project);
    }

    @Transactional
    public ProjectResponse createProject(CreateProjectRequest request) {
        User user = getCurrentUser();

        // Create local storage folder for project files
        String storageDir = System.getProperty("user.home") + "/.devpilot/projects/" + System.currentTimeMillis();
        try {
            Files.createDirectories(Paths.get(storageDir));
        } catch (IOException e) {
            storageDir = "/tmp/devpilot_projects/" + System.currentTimeMillis();
            new File(storageDir).mkdirs();
        }

        Project project = Project.builder()
                .name(request.getName())
                .description(request.getDescription())
                .repositoryUrl(request.getRepositoryUrl())
                .localStoragePath(storageDir)
                .analysisStatus("IDLE")
                .owner(user)
                .build();

        Project saved = projectRepository.save(project);
        return mapToResponse(saved);
    }

    @Transactional
    public void deleteProject(Long id) {
        User user = getCurrentUser();
        Project project = projectRepository.findByIdAndOwner(id, user)
                .orElseThrow(() -> new IllegalArgumentException("Project not found: " + id));
        projectRepository.delete(project);
    }

    public Project getEntity(Long id) {
        User user = getCurrentUser();
        return projectRepository.findByIdAndOwner(id, user)
                .orElseThrow(() -> new IllegalArgumentException("Project not found: " + id));
    }

    public ProjectResponse mapToResponse(Project p) {
        return ProjectResponse.builder()
                .id(p.getId())
                .name(p.getName())
                .description(p.getDescription())
                .repositoryUrl(p.getRepositoryUrl())
                .primaryLanguage(p.getPrimaryLanguage())
                .totalFiles(p.getTotalFiles())
                .totalComponents(p.getTotalComponents())
                .totalDependencies(p.getTotalDependencies())
                .healthScore(p.getHealthScore())
                .analysisStatus(p.getAnalysisStatus())
                .lastAnalyzedAt(p.getLastAnalyzedAt())
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }
}
