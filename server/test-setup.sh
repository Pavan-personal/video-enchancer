#!/bin/bash

echo "🔍 Checking prerequisites..."

# Check FFmpeg
if command -v ffmpeg &> /dev/null; then
    echo "✅ FFmpeg installed: $(ffmpeg -version | head -n1)"
else
    echo "❌ FFmpeg not found. Install with: brew install ffmpeg"
    exit 1
fi

# Check Python
if command -v python3 &> /dev/null; then
    echo "✅ Python3 installed: $(python3 --version)"
else
    echo "❌ Python3 not found"
    exit 1
fi

# Check Python packages
echo ""
echo "🔍 Checking Python packages..."

packages=("cv2:opencv-python" "PIL:pillow" "numpy:numpy" "mediapipe:mediapipe")
missing=()

for pkg in "${packages[@]}"; do
    IFS=':' read -r import_name pip_name <<< "$pkg"
    if python3 -c "import $import_name" 2>/dev/null; then
        echo "✅ $pip_name installed"
    else
        echo "❌ $pip_name not found"
        missing+=("$pip_name")
    fi
done

if [ ${#missing[@]} -gt 0 ]; then
    echo ""
    echo "Install missing packages with:"
    echo "pip3 install ${missing[*]}"
    exit 1
fi

# Check Node.js
echo ""
if command -v node &> /dev/null; then
    echo "✅ Node.js installed: $(node --version)"
else
    echo "❌ Node.js not found"
    exit 1
fi

echo ""
echo "✅ All prerequisites installed!"
echo ""
echo "Next steps:"
echo "1. npm install"
echo "2. cp .env.example .env"
echo "3. npm start"
