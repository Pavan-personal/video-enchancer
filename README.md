# Video Effects App

Add artistic effects to videos: scribbles, paper textures, and person borders.

## Project Structure

```
/
├── venv/                  # Python virtual environment
├── media/                 # Sample video files for testing
├── server/                # Backend (Node.js + Python)
│   ├── server.js
│   ├── process_video.py
│   ├── uploads/           # Temporary uploads (auto-created)
│   ├── outputs/           # Processed videos (auto-created)
│   └── package.json
├── client/                # Frontend (React)
│   ├── src/
│   └── package.json
└── README.md
```

## Prerequisites

### 1. FFmpeg
```bash
brew install ffmpeg
```

### 2. Python Virtual Environment (Already Done ✅)
```bash
# You already did this:
python3 -m venv venv
source venv/bin/activate
pip install opencv-python pillow numpy mediapipe
```

### 3. Node.js
Node.js v18 or higher

## Setup

### Backend Setup:
```bash
cd server
npm install
cp .env.example .env
```

### Frontend Setup:
```bash
cd client
npm install
```

## Running the App

### Option 1: Run Backend and Frontend Separately

**Terminal 1 - Backend:**
```bash
cd server
npm start
```

**Terminal 2 - Frontend:**
```bash
cd client
npm run dev
```

### Option 2: Quick Test Backend Only
```bash
cd server
npm start
# Then test with: curl http://localhost:3000/api/health
```

## Access

- Frontend: http://localhost:5173
- Backend API: http://localhost:3000

## How to Use

1. Open http://localhost:5173 in browser
2. Upload a video file
3. Click "Apply Effects"
4. Wait 30-60 seconds
5. Download processed video

## Effects Applied

- ✨ Random animated scribbles (red, blue, yellow, black)
- 📄 Paper texture overlay
- 👤 White border around detected people

## Troubleshooting

**Python packages not found:**
```bash
# Activate venv first
source venv/bin/activate
pip install opencv-python pillow numpy mediapipe
```

**Port already in use:**
Edit `server/.env` and change PORT

**Processing fails:**
Check that FFmpeg is installed: `ffmpeg -version`

## Tech Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Processing: Python + OpenCV + MediaPipe
- Video: FFmpeg
