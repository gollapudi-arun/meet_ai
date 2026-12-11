import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { processMeetingPipeline } from './server/meetingAgent.ts';
import type { ProcessMeetingRequest } from './src/types/meeting.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '50mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/process-meeting', async (req, res) => {
    try {
      const payload = req.body as ProcessMeetingRequest;
      const result = await processMeetingPipeline(payload);
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to process meeting.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/process-meeting-stream', async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (event: string, data: unknown) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      const payload = req.body as ProcessMeetingRequest;
      sendEvent('progress', {
        stage: 'intake',
        detail: 'Received meeting input and metadata.',
      });
      const result = await processMeetingPipeline(payload, (stage, detail) => {
        sendEvent('progress', { stage, detail });
      });
      sendEvent('complete', result);
      res.end();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to process meeting.';
      sendEvent('error', { error: message });
      res.end();
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
