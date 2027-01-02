package com.placement.portal.controller;

import com.placement.portal.dto.LearningVideoRequest;
import com.placement.portal.dto.LearningVideoResponse;
import com.placement.portal.service.LearningVideoService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class LearningVideoController {

    private final LearningVideoService videoService;

    public LearningVideoController(LearningVideoService videoService) {
        this.videoService = videoService;
    }

    @GetMapping("/student/videos")
    @PreAuthorize("hasAnyRole('STUDENT', 'ADMIN')")
    public ResponseEntity<List<LearningVideoResponse>> getPublishedVideos(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String search) {

        if (search != null && !search.isBlank()) {
            return ResponseEntity.ok(
                    videoService.searchPublishedVideos(search)
            );
        }

        if (category != null && !category.isBlank()) {
            return ResponseEntity.ok(
                    videoService.getPublishedVideosByCategory(category)
            );
        }

        return ResponseEntity.ok(videoService.getPublishedVideos());
    }

    @GetMapping("/admin/videos")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<LearningVideoResponse>> getAllVideos() {
        return ResponseEntity.ok(videoService.getAllVideos());
    }

    @PostMapping("/admin/videos")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<LearningVideoResponse> createVideo(
            @Valid @RequestBody LearningVideoRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(videoService.createVideo(request));
    }

    @PutMapping("/admin/videos/{videoId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<LearningVideoResponse> updateVideo(
            @PathVariable Long videoId,
            @Valid @RequestBody LearningVideoRequest request) {

        return ResponseEntity.ok(
                videoService.updateVideo(videoId, request)
        );
    }

    @DeleteMapping("/admin/videos/{videoId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteVideo(@PathVariable Long videoId) {
        videoService.deleteVideo(videoId);
        return ResponseEntity.noContent().build();
    }
}