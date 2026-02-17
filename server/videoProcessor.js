import { GoogleGenAI } from '@google/genai';
import { promises as fs } from 'fs';
import path from 'path';
import { execSync, exec } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let ai;

function getAI() {
  if (!ai) {
    ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY });
  }
  return ai;
}

const EFFECT_PROMPT = `Edit this photo to look like a stylized social media edit. Follow these rules EXACTLY:

1. WHITE OUTLINE: Add a clean, solid white outline border tightly around the main subject (person, object, animal). The outline should be smooth and consistent, about 5-8 pixels thick. Like a sticker cutout effect.

2. SCRIBBLES IN BACKGROUND ONLY: Add simple, minimal hand-drawn doodles ONLY in the background areas (NOT on the main subject). Use these specific elements: small hearts, stars, simple wavy lines, small arrows, tiny circles. Use colors: red, blue, green, yellow, cyan. Keep them sparse and clean — NOT chaotic or dense. Think Instagram/TikTok aesthetic, not graffiti.

3. PAPER FRAME: Make the entire image look like it's printed on rough, textured craft paper. Add visible paper grain, slight crumpling texture, and slightly rough/torn edges around the border of the image. The paper effect should be strong and obvious — like a photo printed on brown/cream craft paper.

IMPORTANT: Do NOT add text, words, or letters. Do NOT change the main subject. Keep the subject crystal clear and untouched except for the white outline.`;

/**
 * Extract frames from video at given interval using ffmpeg
 */
async function extractFrames(videoPath, outputDir, intervalSec) {
  await fs.mkdir(outputDir, { recursive: true });

  // Get video info
  const probeCmd = `ffprobe -v error -select_streams v:0 -show_entries stream=duration,r_frame_rate -of json "${videoPath}"`;
  const probeResult = execSync(probeCmd, { encoding: 'utf-8' });
  const probeData = JSON.parse(probeResult);
  const stream = probeData.streams[0];

  const duration = parseFloat(stream.duration);
  const [num, den] = stream.r_frame_rate.split('/');
  const fps = parseInt(num) / parseInt(den);

  console.log(`Video: ${duration.toFixed(1)}s, ${fps.toFixed(1)}fps`);

  // Extract frames
  const extractCmd = `ffmpeg -y -i "${videoPath}" -vf "fps=1/${intervalSec}" "${outputDir}/frame_%04d.png"`;
  execSync(extractCmd, { stdio: 'pipe' });

  const files = (await fs.readdir(outputDir))
    .filter(f => f.startsWith('frame_') && f.endsWith('.png'))
    .sort();

  console.log(`Extracted ${files.length} frames (every ${intervalSec}s)`);
  return { files, duration, fps };
}

/**
 * Send a frame to Nano Banana API for styling
 */
async function styleFrame(imagePath, frameIndex, totalFrames) {
  const imageData = await fs.readFile(imagePath);
  const base64Image = imageData.toString('base64');

  const maxRetries = 3;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await getAI().models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: [
          {
            inlineData: {
              mimeType: 'image/png',
              data: base64Image,
            },
          },
          { text: EFFECT_PROMPT },
        ],
      });

      // Extract image from response
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const buffer = Buffer.from(part.inlineData.data, 'base64');
          console.log(`  ✅ Frame ${frameIndex + 1}/${totalFrames} styled`);
          return buffer;
        }
      }

      console.log(`  ⚠️ Frame ${frameIndex + 1}: No image in response, retrying...`);
    } catch (error) {
      console.error(`  ❌ Frame ${frameIndex + 1} attempt ${attempt} failed: ${error.message}`);
      if (attempt < maxRetries) {
        await new Promise(r => setTimeout(r, 2000 * attempt));
      }
    }
  }

  // Fallback: return original frame
  console.log(`  ⚠️ Frame ${frameIndex + 1}: Using original (all retries failed)`);
  return await fs.readFile(imagePath);
}

/**
 * Reassemble styled frames into video with interpolation + audio
 */
async function reassembleVideo(styledDir, originalVideo, outputPath, intervalSec, fps) {
  // Step 1: Create video from styled frames with interpolation
  const tempVideo = outputPath + '.temp.mp4';

  // Use minterpolate to smooth between frames
  const assembleCmd = `ffmpeg -y -framerate ${1 / intervalSec} -i "${styledDir}/styled_%04d.png" -vf "minterpolate=fps=${Math.min(fps, 30)}:mi_mode=blend" -c:v libx264 -pix_fmt yuv420p -crf 18 -preset fast "${tempVideo}"`;

  try {
    execSync(assembleCmd, { stdio: 'pipe', timeout: 180000 });
  } catch {
    // Fallback: duplicate frames to match fps
    console.log('  Interpolation failed, using frame duplication...');
    const simpleCmdStr = `ffmpeg -y -framerate ${1 / intervalSec} -i "${styledDir}/styled_%04d.png" -vf "fps=${Math.min(fps, 30)}" -c:v libx264 -pix_fmt yuv420p -crf 18 -preset fast "${tempVideo}"`;
    execSync(simpleCmdStr, { stdio: 'pipe' });
  }

  // Step 2: Mux with original audio
  const finalCmd = `ffmpeg -y -i "${tempVideo}" -i "${originalVideo}" -map 0:v:0 -map 1:a? -c:v copy -c:a aac -shortest "${outputPath}"`;
  execSync(finalCmd, { stdio: 'pipe' });

  // Cleanup temp
  try { await fs.unlink(tempVideo); } catch {}
}

/**
 * Main processing pipeline
 */
export async function processVideo(inputPath, outputPath, intervalSec = 0.5, onProgress = () => {}) {
  const startTime = Date.now();
  const framesDir = path.join(__dirname, `temp_frames_${Date.now()}`);
  const styledDir = path.join(__dirname, `styled_frames_${Date.now()}`);

  try {
    await fs.mkdir(styledDir, { recursive: true });

    // 1. Extract frames
    console.log('📸 Extracting frames...');
    onProgress({ status: 'extracting', progress: 0, total: 0 });
    const { files, duration, fps } = await extractFrames(inputPath, framesDir, intervalSec);

    // 2. Style each frame with Nano Banana
    console.log(`🎨 Styling ${files.length} frames with Nano Banana...`);
    onProgress({ status: 'styling', progress: 0, total: files.length });

    for (let i = 0; i < files.length; i++) {
      const framePath = path.join(framesDir, files[i]);
      const styledBuffer = await styleFrame(framePath, i, files.length);

      const styledPath = path.join(styledDir, `styled_${String(i + 1).padStart(4, '0')}.png`);
      await fs.writeFile(styledPath, styledBuffer);
      onProgress({ status: 'styling', progress: i + 1, total: files.length });
    }

    // 3. Reassemble video
    console.log('🎬 Reassembling video...');
    onProgress({ status: 'assembling', progress: files.length, total: files.length });
    await reassembleVideo(styledDir, inputPath, outputPath, intervalSec, fps);

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`✅ Done! ${files.length} frames processed in ${elapsed}s`);

    return {
      framesProcessed: files.length,
      duration: duration,
      processingTime: elapsed
    };
  } finally {
    // Cleanup temp directories
    try { await fs.rm(framesDir, { recursive: true, force: true }); } catch {}
    try { await fs.rm(styledDir, { recursive: true, force: true }); } catch {}
  }
}
