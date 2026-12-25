package com.placement.portal.service.impl;

import com.placement.portal.dto.LearningVideoRequest;
import com.placement.portal.dto.LearningVideoResponse;
import com.placement.portal.entity.LearningVideo;
import com.placement.portal.repository.LearningVideoRepository;
import com.placement.portal.service.LearningVideoService;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
@Transactional
public class LearningVideoServiceImpl implements LearningVideoService {

    private final LearningVideoRepository videoRepository;

    public LearningVideoServiceImpl(LearningVideoRepository videoRepository) {
        this.videoRepository = videoRepository;
    }

    @Override
    public LearningVideoResponse createVideo(LearningVideoRequest request) {
        validateRequest(request);

        LearningVideo video = new LearningVideo();
        copyRequestToEntity(request, video);

        return toResponse(videoRepository.save(video));
    }

    @Override
    @Transactional(readOnly = true)
    public List<LearningVideoResponse> getPublishedVideos() {
        return videoRepository.findByPublishedTrueOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<LearningVideoResponse> getPublishedVideosByCategory(
            String category) {

        if (category == null || category.isBlank()) {
            return getPublishedVideos();
        }

        return videoRepository
                .findByCategoryIgnoreCaseAndPublishedTrueOrderByCreatedAtDesc(
                        category.trim()
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<LearningVideoResponse> searchPublishedVideos(String query) {
        if (query == null || query.isBlank()) {
            return getPublishedVideos();
        }

        return videoRepository
                .findByTitleContainingIgnoreCaseAndPublishedTrueOrderByCreatedAtDesc(
                        query.trim()
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<LearningVideoResponse> getAllVideos() {
        return videoRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public LearningVideoResponse updateVideo(
            Long videoId,
            LearningVideoRequest request) {

        validateRequest(request);

        LearningVideo video = videoRepository.findById(videoId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Video was not found"
                ));

        copyRequestToEntity(request, video);

        return toResponse(videoRepository.save(video));
    }

    @Override
    public void deleteVideo(Long videoId) {
        LearningVideo video = videoRepository.findById(videoId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Video was not found"
                ));

        videoRepository.delete(video);
    }

    private void validateRequest(LearningVideoRequest request) {
        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Video request is required"
            );
        }

        if (request.getTitle() == null || request.getTitle().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Video title is required"
            );
        }

        if (request.getVideoUrl() == null || request.getVideoUrl().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Video URL is required"
            );
        }
    }

    private void copyRequestToEntity(
            LearningVideoRequest request,
            LearningVideo video) {

        video.setTitle(request.getTitle().trim());
        video.setDescription(request.getDescription());
        video.setVideoUrl(request.getVideoUrl().trim());
        video.setCategory(
                request.getCategory() == null
                        ? null
                        : request.getCategory().trim().toLowerCase(Locale.ROOT)
        );
        video.setDurationMinutes(request.getDurationMinutes());
        video.setPublished(Boolean.TRUE.equals(request.getPublished()));
    }

    private LearningVideoResponse toResponse(LearningVideo video) {
        return LearningVideoResponse.builder()
                .id(video.getId())
                .title(video.getTitle())
                .description(video.getDescription())
                .videoUrl(video.getVideoUrl())
                .category(video.getCategory())
                .durationMinutes(video.getDurationMinutes())
                .published(video.isPublished())
                .createdAt(video.getCreatedAt())
                .build();
    }
}