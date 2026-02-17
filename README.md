# Video Effects Studio

AI-powered video effects using Google Nano Banana (Gemini 2.5 Flash Image).

## Quick Start with Docker

```bash
# Clone the repo
git clone <repo-url>
cd video-effects-app

# Run with Docker
GOOGLE_API_KEY=your_key_here docker compose up --build
```

Open: http://localhost:3000

That's it.

## Manual Setup

### Prerequisites
- Node.js 18+
- FFmpeg (`brew install ffmpeg`)

### Install
```bash
cd server && npm install
cd ../client && npm install
```

### Configure
```bash
echo "GOOGLE_API_KEY=your_key_here" > server/.env
```

### Run
```bash
# Terminal 1
cd server && npm start

# Terminal 2
cd client && npm run dev
```

Open: http://localhost:5173

## Project Structure
```
├── server/              # Node.js + Express backend
│   ├── server.js        # API server
│   └── videoProcessor.js # Nano Banana video pipeline
├── client/              # React + Tailwind frontend
│   └── src/App.jsx      # Main UI
├── Dockerfile
├── docker-compose.yml
└── media/               # Sample videos
```

## How It Works
1. Upload video
2. FFmpeg extracts frames (every 0.25s/0.5s/1s)
3. Each frame → Nano Banana API → styled frame
4. FFmpeg reassembles with interpolation + original audio
5. Download result

## Effects
- Colorful hand-drawn scribbles in background
- Paper texture overlay
- White sticker-style border around subjects
