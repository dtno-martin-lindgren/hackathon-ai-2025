# Quick Start Guide

## ✅ What's Done
- Backend API created (Express.js + FFmpeg)
- Frontend UI created (React + Vite)
- Project structure ready
- Dependencies installed

## ⚠️ Missing Requirement
**FFmpeg** is not installed. You need it for video processing.

### Install FFmpeg (Windows):
**Option 1: Chocolatey (recommended)**
```powershell
choco install ffmpeg
```

**Option 2: Manual**
1. Download from: https://www.gyan.dev/ffmpeg/builds/
2. Extract to `C:\ffmpeg`
3. Add `C:\ffmpeg\bin` to PATH

**Option 3: Winget**
```powershell
winget install ffmpeg
```

## 🚀 Running the App

### Terminal 1 - Backend
```bash
cd C:\Repo\Hackathon\slideshow-ai-phase1\backend
npm run dev
```
Server runs on: http://localhost:3001

### Terminal 2 - Frontend
```bash
cd C:\Repo\Hackathon\slideshow-ai-phase1\frontend
npm run dev
```
UI opens on: http://localhost:5173

## 🎯 How to Use
1. Open http://localhost:5173 in browser
2. Click "Select Images" - choose 2-10 hotel images
3. Click "Generate Slideshow"
4. Watch/download your video!

## 📁 Project Structure
```
slideshow-ai-phase1/
├── backend/
│   ├── server.js          # API server
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx        # Main UI
│   │   └── App.css        # Styling
│   └── package.json
├── uploads/               # Temp image storage
└── output/                # Generated videos
```

## 🔧 Current Implementation (Phase 1)
- **Video creation**: FFmpeg concatenation with crossfade
- **Duration**: 2 seconds per image
- **Resolution**: 1920x1080 (auto-scaled)
- **Format**: MP4 (H.264)

## 🚀 Next Steps (Phase 2)
1. Add RIFE for smooth frame interpolation
2. Integrate Gemini AI for smart features:
   - Image analysis and ordering
   - Prompt-based styling
   - Content-aware pacing

## 🐛 Troubleshooting
- **Port 3001 in use?** Change PORT in `backend/server.js`
- **CORS errors?** Backend already has CORS enabled
- **FFmpeg errors?** Make sure it's in PATH and restart terminal
