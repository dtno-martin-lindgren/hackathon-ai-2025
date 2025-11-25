# Hotel Slideshow AI - Phase 1

**Hackathon Project**: AI-powered hotel image slideshow generator

## Overview
Transform static hotel images into smooth, cinematic video slideshows using RIFE frame interpolation.

## Architecture
```
React UI (upload) → Node.js API → RIFE → MP4 Video
```

## Phase 1 Goals
- ✅ API endpoint to generate slideshows from 2-10 images
- ✅ React UI for testing/uploading images
- ✅ RIFE integration for smooth transitions
- ✅ Output: MP4 video file

## Phase 2 (Future)
- Gemini AI integration for prompt-based enhancements
- Smart image ordering based on content
- Style/mood adjustments via text prompts

## Setup Instructions

### Prerequisites
- Node.js 22+
- Python 3.10+ (installed via `py` command)

### Installation
```bash
# Backend
cd backend
npm install

# Frontend
cd frontend
npm install

# RIFE (Python)
cd backend
git clone https://github.com/hzwer/ECCV2022-RIFE rife
cd rife
py -m pip install torch torchvision opencv-python numpy
```

### Run
```bash
# Backend (terminal 1)
cd backend
npm run dev

# Frontend (terminal 2)
cd frontend
npm run dev
```

## API Usage
```bash
POST http://localhost:3001/api/generate-slideshow
Content-Type: multipart/form-data

images: [file1.jpg, file2.jpg, ...]
```

Response: MP4 video file

## Tech Stack
- **Frontend**: React + Vite
- **Backend**: Express.js
- **AI**: RIFE (frame interpolation)
- **Future**: Gemini API (Phase 2)
