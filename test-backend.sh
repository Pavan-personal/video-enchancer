#!/bin/bash

echo "🧪 Testing Video Effects Backend"
echo ""

# Check if server is running
echo "1. Testing health endpoint..."
response=$(curl -s http://localhost:3000/api/health)
if [[ $response == *"ok"* ]]; then
    echo "✅ Server is running"
else
    echo "❌ Server not responding. Make sure it's running: cd server && npm start"
    exit 1
fi

# Check for video file
echo ""
echo "2. Looking for test video in /media..."
video_file=$(ls media/*.mp4 2>/dev/null | head -n 1)

if [ -z "$video_file" ]; then
    echo "❌ No video file found in /media"
    echo "   Place a .mp4 file in the /media folder and try again"
    exit 1
fi

echo "✅ Found: $video_file"

# Process video
echo ""
echo "3. Processing video (this will take 30-60 seconds)..."
echo "   Uploading: $video_file"

response=$(curl -s -X POST \
  -F "video=@$video_file" \
  http://localhost:3000/api/process-video)

echo ""
echo "Response:"
echo "$response" | python3 -m json.tool

# Check if successful
if [[ $response == *"success"* ]]; then
    echo ""
    echo "✅ Video processed successfully!"
    echo ""
    output_file=$(echo "$response" | python3 -c "import sys, json; print(json.load(sys.stdin)['filename'])" 2>/dev/null)
    if [ ! -z "$output_file" ]; then
        echo "📹 Processed video: server/outputs/$output_file"
        echo "   Open it to see the effects!"
    fi
else
    echo ""
    echo "❌ Processing failed. Check server logs for details."
fi
