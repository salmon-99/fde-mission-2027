package com.placement.portal.service;

import com.placement.portal.dto.LearningVideoRequest;
import com.placement.portal.dto.LearningVideoResponse;

import java.util.List;

public interface LearningVideoService {

    LearningVideoResponse createVideo(LearningVideoRequest request);

    List<LearningVideoResponse> getPublishedVideos();

    List<LearningVideoResponse> getPublishedVideosByCategory(String category);

    List<LearningVideoResponse> searchPublishedVideos(String query);

    List<LearningVideoResponse> getAllVideos();

    LearningVideoResponse updateVideo(
            Long videoId,
            LearningVideoRequest request
    );

    void deleteVideo(Long videoId);
}