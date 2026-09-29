package com.devpilot.project.repository;

import com.devpilot.auth.model.User;
import com.devpilot.project.model.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findAllByOwnerOrderByUpdatedAtDesc(User owner);
    Optional<Project> findByIdAndOwner(Long id, User owner);
}
