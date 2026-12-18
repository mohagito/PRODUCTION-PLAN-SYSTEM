import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getSupabaseStatus } from './server/integrations/supabase.ts';
import { getOpenAIAstraStatus } from './server/integrations/openaiAstra.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // Clean server-side integration endpoints prepared for Supabase & OpenAI GPT-6.3 Astra
  app.get('/api/integrations/status', (_req, res) => {
    res.json({
      platform: 'PRODUCTION PLAN SYSTEM',
      environmentMode: 'demo',
      supabase: getSupabaseStatus(),
      openai: getOpenAIAstraStatus(),
      timestamp: new Date().toISOString(),
    });
  });

  // Server-side AI assistant endpoint scaffold (no live LLM call yet — demo contract)
  app.post('/api/ai/assistant', (req, res) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ error: 'Prompt is required.' });
      return;
    }

    const astra = getOpenAIAstraStatus();
    res.status(200).json({
      mode: 'demo',
      connected: false,
      targetModel: astra.targetModel,
      message:
        'Server endpoint /api/ai/assistant is ready for OpenAI GPT-6.3 Astra integration. Client is currently running local demo calculations.',
    });
  });

  // Server-side Knowledge Center document upload metadata endpoint scaffold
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
