#!/bin/bash

echo "🚀 Setting up Video Effects App..."
echo ""

# Check if venv exists
if [ ! -d "venv" ]; then
    echo "❌ Virtual environment not found!"
    echo "Run these commands first:"
    echo "  python3 -m venv venv"
    echo "  source venv/bin/activate"
    echo "  pip install opencv-python pillow numpy mediapipe"
    exit 1
fi

echo "✅ Virtual environment found"

# Check FFmpeg
if ! command -v ffmpeg &> /dev/null; then
    echo "❌ FFmpeg not found. Install with: brew install ffmpeg"
    exit 1
fi
echo "✅ FFmpeg installed"

# Setup backend
echo ""
echo "📦 Installing backend dependencies..."
cd server
npm install

if [ ! -f ".env" ]; then
    cp .env.example .env
    echo "✅ Created server/.env file"
fi

cd ..

# Setup frontend
echo ""
echo "📦 Installing frontend dependencies..."
cd client
npm install
cd ..

echo ""
echo "✅ Setup complete!"
echo ""
echo "To run the app:"
echo "  Terminal 1: cd server && npm start"
echo "  Terminal 2: cd client && npm run dev"
echo ""
echo "Then open: http://localhost:5173"
