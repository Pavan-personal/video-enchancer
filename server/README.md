# Video Effects Backend

Node.js + Express backend for video processing with Python.

## Prerequisites

### 1. System Dependencies

**FFmpeg:**
```bash
brew install ffmpeg
```

**Python Virtual Environment (in project root):**
```bash
# From project root (not /server)
python3 -m venv venv
source venv/bin/activate
pip install opencv-python pillow numpy mediapipe
```

### 2. Node.js
Node.js v18 or higher

**Note:** The server uses the Python venv from `../venv/bin/python` (project root)

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.env` file:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env`:
   ```
   PORT=3000
   ```

## Running

```bash
npm start
```

Or with auto-reload:
```bash
npm run dev
```

Server will run at: `http://localhost:3000`

## API Endpoints

### POST `/api/process-video`
Upload and process video with effects.

**Request:**
- Method: POST
- Content-Type: multipart/form-data
- Body: `video` file field

**Response:**
```json
{
  "success": true,
  "message": "Video processed successfully",
  "outputUrl": "/outputs/processed-1234567890.mp4",
  "filename": "processed-1234567890.mp4"
}
```

### GET `/api/health`
Health check endpoint.

**Response:**
```json
{
  "status": "ok"
}
```

### GET `/outputs/:filename`
Download processed video files.

## How It Works

1. Client uploads video via multipart form
2. Server saves to `uploads/` directory
3. Server spawns Python process to apply effects:
   - Extract frames with FFmpeg
   - Detect people with MediaPipe
   - Add white borders around people
   - Add paper texture overlay
   - Draw random scribbles
   - Reassemble with FFmpeg
4. Processed video saved to `outputs/`
5. Server returns download URL
6. Original upload deleted

## Processing Time

- 10 second video: ~30-60 seconds
- Depends on video resolution and length

## Troubleshooting

**"FFmpeg not found":**
```bash
ffmpeg -version  # Check if installed
brew install ffmpeg  # Install if missing
```

**"Python module not found":**
```bash
pip3 install opencv-python pillow numpy mediapipe
```

**"Port already in use":**
Change PORT in `.env` file

## File Structure

```
server/
├── server.js           # Express server
├── process_video.py    # Python video processing
├── package.json
├── .env
├── uploads/           # Temporary uploads (auto-created)
└── outputs/           # Processed videos (auto-created)
```
