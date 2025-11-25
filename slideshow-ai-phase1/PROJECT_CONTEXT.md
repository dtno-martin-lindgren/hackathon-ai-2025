# Slideshow AI - Project Context

## Project Location
`C:\Repo\Hackathon\slideshow-ai-phase1`

## NEW PIVOT - Single Image to Video (Hackathon Focus)

### What We're Building
AI-enhanced video generator that creates 8-second videos from a single hotel image

### Current Hardware
- CPU: Intel i7-1260P (12 cores, 16 threads)
- RAM: 32 GB
- GPU: Intel Iris Xe (integrated) - No NVIDIA CUDA
- **Constraint**: No local AI video generation (requires NVIDIA GPU)

## Implementation Plan

### ✅ Step 1: Basic Video with Zoom (COMPLETED)
- FFmpeg zoompan filter integration
- 4 cinematic effects: zoom-in, zoom-out, pan-left, pan-right
- 2 seconds per image at 30fps, 1920x1080
- Effects rotate across multiple images

### ⏳ Step 2: Gemini Enhancement (NEXT)
- Integrate Google Gemini Vision API
- Analyze image for focal points (faces, landmarks, scenery)
- Calculate intelligent zoom/pan paths based on content
- Smart effect selection per image type
- **This makes it legitimately "AI-enhanced"**

### ⏳ Step 3: Standalone API
- Create dedicated endpoint for single image → video
- Remove multi-image slideshow dependencies
- Clean API interface for hackathon demo
- Input: 1 image + optional prompt
- Output: 8-sec MP4 video

## Tech Stack
- Backend: Node.js + Express + FFmpeg
- AI: Google Gemini Vision API
- Frontend: React + Vite (for testing)

## Running the App
```bash
# Backend
cd C:\Repo\Hackathon\slideshow-ai-phase1\backend
npm run dev

# Frontend  
cd C:\Repo\Hackathon\slideshow-ai-phase1\frontend
npm run dev
```

## Status
✅ Step 1: Basic zoompan complete
⏳ Step 2: Gemini integration - IN PROGRESS
⏳ Step 3: API finalization - PENDING
📅 Hackathon deadline: 7 hours remaining
📅 Last worked on: 2025-11-25
