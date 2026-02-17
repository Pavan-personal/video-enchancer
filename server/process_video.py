#!/usr/bin/env python3
"""
Video Effects Processor - Optimized
Processes video in-memory: scribbles, paper texture, person borders.
"""
import cv2
import numpy as np
import sys
import os
import subprocess
import random
import time

def generate_scribble_points(width, height, seed):
    """Pre-generate scribble curve points"""
    rng = random.Random(seed)
    scribbles = []
    num = rng.randint(3, 5)
    colors = [(0, 0, 255), (255, 0, 0), (0, 255, 255), (0, 0, 0)]  # BGR

    for _ in range(num):
        color = rng.choice(colors)
        thickness = rng.randint(2, 5)
        sx = rng.randint(0, width)
        sy = rng.randint(0, height)
        pts = []
        for i in range(10):
            x = max(0, min(width, sx + rng.randint(-50, 50) * i))
            y = max(0, min(height, sy + rng.randint(-50, 50) * i))
            pts.append([x, y])
        scribbles.append((np.array(pts, dtype=np.int32), color, thickness))
    return scribbles


def draw_scribbles(frame, scribbles):
    """Draw pre-generated scribbles using OpenCV (no PIL)"""
    overlay = frame.copy()
    for pts, color, thickness in scribbles:
        cv2.polylines(overlay, [pts], False, color, thickness, cv2.LINE_AA)
    # Blend for slight transparency
    cv2.addWeighted(overlay, 0.7, frame, 0.3, 0, frame)
    return frame


def apply_paper_texture(frame, base_texture, frame_num, width, height):
    """Apply dynamic paper texture with shifting, warping, and varying grain"""
    texture = base_texture.copy()

    # 1. Shift texture position over time (panning effect)
    shift_x = int(np.sin(frame_num * 0.05) * 15)
    shift_y = int(np.cos(frame_num * 0.07) * 10)
    M_shift = np.float32([[1, 0, shift_x], [0, 1, shift_y]])
    texture = cv2.warpAffine(texture, M_shift, (width, height), borderMode=cv2.BORDER_WRAP)

    # 2. Slight rotation wobble
    angle = np.sin(frame_num * 0.03) * 1.5  # wobble ±1.5 degrees
    center = (width // 2, height // 2)
    M_rot = cv2.getRotationMatrix2D(center, angle, 1.0)
    texture = cv2.warpAffine(texture, M_rot, (width, height), borderMode=cv2.BORDER_REFLECT)

    # 3. Flickering grain intensity
    grain_intensity = 0.20 + 0.10 * np.sin(frame_num * 0.15)
    cv2.addWeighted(frame, 1.0 - grain_intensity, texture, grain_intensity, 0, frame)

    # 4. Occasional darker spots (like paper aging)
    if frame_num % 12 < 3:
        spot_x = int((np.sin(frame_num * 0.1) * 0.3 + 0.5) * width)
        spot_y = int((np.cos(frame_num * 0.13) * 0.3 + 0.5) * height)
        cv2.circle(frame, (spot_x, spot_y), random.randint(30, 80), (200, 195, 185), -1)
        # Re-blend so spot is subtle
        cv2.addWeighted(frame, 0.95, frame, 0.05, 0, frame)

    return frame


def add_person_border(frame, prev_gray, curr_gray):
    """
    Simple foreground detection using frame differencing + thresholding.
    Not perfect, but fast and no ML dependency.
    """
    if prev_gray is None:
        return frame

    diff = cv2.absdiff(prev_gray, curr_gray)
    _, mask = cv2.threshold(diff, 25, 255, cv2.THRESH_BINARY)

    # Clean up mask
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel, iterations=2)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel, iterations=1)

    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    # Only draw borders around significant contours
    min_area = frame.shape[0] * frame.shape[1] * 0.01  # 1% of frame
    for c in contours:
        if cv2.contourArea(c) > min_area:
            cv2.drawContours(frame, [c], -1, (255, 255, 255), 6, cv2.LINE_AA)

    return frame


def process_video(input_path, output_path):
    start_time = time.time()
    print(f"Processing: {input_path}")

    cap = cv2.VideoCapture(input_path)
    if not cap.isOpened():
        print(f"Error: Cannot open video {input_path}")
        sys.exit(1)

    fps = cap.get(cv2.CAP_PROP_FPS)
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    print(f"Video: {width}x{height} @ {fps}fps, {total_frames} frames")

    # Use a temp file, then copy audio from original
    temp_output = output_path + '.temp.mp4'

    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    writer = cv2.VideoWriter(temp_output, fourcc, fps, (width, height))

    if not writer.isOpened():
        print("Error: Cannot create output video writer")
        sys.exit(1)

    # Pre-generate paper noise textures (reuse every 30 frames)
    num_textures = 30
    textures = []
    for i in range(num_textures):
        np.random.seed(i * 42)
        t = np.random.randint(215, 240, (height, width, 3), dtype=np.uint8)
        textures.append(t)

    prev_gray = None
    frame_num = 0

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        curr_gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

        # 1. Person/foreground white border
        frame = add_person_border(frame, prev_gray, curr_gray)
        prev_gray = curr_gray

        # 2. Paper texture (dynamic)
        texture = textures[frame_num % num_textures]
        frame = apply_paper_texture(frame, texture, frame_num, width, height)

        # 3. Scribbles (change every 6 frames for animation)
        scribble_seed = frame_num // 6
        scribbles = generate_scribble_points(width, height, scribble_seed)
        frame = draw_scribbles(frame, scribbles)

        writer.write(frame)
        frame_num += 1

        if frame_num % 50 == 0:
            elapsed = time.time() - start_time
            print(f"  {frame_num}/{total_frames} frames ({elapsed:.1f}s)")

    cap.release()
    writer.release()

    # Mux with ffmpeg to get proper mp4 + copy audio from original
    print("Finalizing video with ffmpeg...")
    cmd = [
        'ffmpeg', '-y',
        '-i', temp_output,
        '-i', input_path,
        '-c:v', 'libx264',
        '-crf', '23',
        '-preset', 'fast',
        '-map', '0:v:0',
        '-map', '1:a?',
        '-c:a', 'aac',
        '-shortest',
        '-pix_fmt', 'yuv420p',
        output_path
    ]
    subprocess.run(cmd, check=True, capture_output=True)

    # Cleanup temp
    try:
        os.remove(temp_output)
    except:
        pass

    elapsed = time.time() - start_time
    print(f"Done! {frame_num} frames in {elapsed:.1f}s ({frame_num/elapsed:.0f} fps)")


if __name__ == '__main__':
    if len(sys.argv) != 3:
        print("Usage: python process_video.py <input> <output>")
        sys.exit(1)

    process_video(sys.argv[1], sys.argv[2])
