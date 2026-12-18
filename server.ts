import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getSupabaseStatus } from './server/integrations/supabase.ts';
import {
  analyzeProductionPlan,
  askAstra,
  getOpenAIAstraStatus,
} from './server/integrations/openaiAstra.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/integrations/status', (_req, res) => {
    res.json({
      platform: 'PRODUCTION PLAN SYSTEM',
      environmentMode: getOpenAIAstraStatus().configured ? 'live' : 'demo',
      supabase: getSupabaseStatus(),
      openai: getOpenAIAstraStatus(),
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/ai/assistant', async (req, res) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ error: 'Prompt is required.' });
      return;
    }
    if (prompt.length > 12000) {
      res.status(413).json({ error: 'Prompt is too long. Please shorten your question.' });
      return;
    }

    try {
      const answer = await askAstra(prompt);
      res.json({
        mode: 'live',
        connected: true,
        targetModel: getOpenAIAstraStatus().targetModel,
        answer,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Astra request failed.';
      const status = message.includes('not configured') ? 503 : 502;
      res.status(status).json({ mode: 'error', connected: false, error: message });
    }
  });

  app.post('/api/ai/planning/analyze', async (req, res) => {
    const payload = req.body?.context;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      res.status(400).json({ error: 'A planning context object is required.' });
      return;
    }

    try {
      const analysis = await analyzeProductionPlan(payload as Record<string, unknown>);
      res.json({
        mode: 'live',
        connected: true,
        targetModel: getOpenAIAstraStatus().targetModel,
        analysis,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Planning analysis failed.';
      const status = message.includes('not configured') ? 503 : 502;
      res.status(status).json({ mode: 'error', connected: false, error: message });
    }
  });

  app.post('/api/knowledge/documents', (req, res) => {
    const { name, category, sizeBytes } = req.body ?? {};
    if (!name || !category) {
      res.status(400).json({ error: 'Document name and category are required.' });
      return;
    }

    res.status(202).json({
      mode: 'demo',
      persistedToSupabase: false,
      accepted: {
        name,
        category,
        sizeBytes: Number(sizeBytes) || 0,
        status: 'demo_indexed',
      },
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PRODUCTION PLAN SYSTEM server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PRODUCTION PLAN SYSTEM server:', err);
  process.exit(1);
});
