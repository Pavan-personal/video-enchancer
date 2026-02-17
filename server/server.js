import express from 'express';
import multer from 'multer';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { promises as fs } from 'fs';
import { processVideo } from './videoProcessor.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(cors());
app.use(express.json());
app.use('/outputs', express.static(path.join(__dirname, 'outputs')));

await fs.mkdir(path.join(__dirname, 'uploads'), { recursive: true });
await fs.mkdir(path.join(__dirname, 'outputs'), { recursive: true });

const storage = multer.diskStorage({
  destination: path.join(__dirname, 'uploads'),
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } }); // 100MB

app.post('/api/process-video', upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No video file uploaded' });
    }

    const inputPath = req.file.path;
    const outputFilename = `processed-${Date.now()}.mp4`;
    const outputPath = path.join(__dirname, 'outputs', outputFilename);
    const frameInterval = parseFloat(req.body.frameInterval) || 0.5;
    const jobId = Date.now().toString();

    console.log(`Processing video: ${inputPath} (frame every ${frameInterval}s)`);

    // Store progress for SSE
    app.locals.jobs = app.locals.jobs || {};
    app.locals.jobs[jobId] = { progress: 0, total: 0, status: 'extracting', done: false };

    // Start processing in background
    processVideo(inputPath, outputPath, frameInterval, (progress) => {
      app.locals.jobs[jobId] = { ...app.locals.jobs[jobId], ...progress };
    }).then(async (result) => {
      try { await fs.unlink(inputPath); } catch {}
      app.locals.jobs[jobId] = {
        ...app.locals.jobs[jobId],
        done: true,
        status: 'done',
        outputUrl: `/outputs/${outputFilename}`,
        filename: outputFilename,
        stats: result
      };
    }).catch((error) => {
      app.locals.jobs[jobId] = {
        ...app.locals.jobs[jobId],
        done: true,
        status: 'error',
        error: error.message
      };
    });

    res.json({ jobId });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// SSE endpoint for progress
app.get('/api/progress/:jobId', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const jobId = req.params.jobId;
  const interval = setInterval(() => {
    const job = app.locals.jobs?.[jobId];
    if (!job) {
      res.write(`data: ${JSON.stringify({ status: 'unknown' })}\n\n`);
      clearInterval(interval);
      res.end();
      return;
    }

    res.write(`data: ${JSON.stringify(job)}\n\n`);

    if (job.done) {
      clearInterval(interval);
      // Cleanup job after a delay
      setTimeout(() => { delete app.locals.jobs[jobId]; }, 60000);
      res.end();
    }
  }, 500);

  req.on('close', () => clearInterval(interval));
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
