package com.travelbuddy.controller;

import com.travelbuddy.service.SseRelayService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

@Slf4j
@RestController
@RequestMapping("/api/v1/stream")
@RequiredArgsConstructor
public class StreamController {

    private final SseRelayService sseRelayService;

    @GetMapping(value = "/{sessionId}", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<String> streamPlanningEvents(@PathVariable String sessionId) {
        log.debug("SSE stream requested for session: {}", sessionId);
        return sseRelayService.streamPlanningEvents(sessionId);
    }
}
