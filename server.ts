import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

app.use(express.json());

/**
 * Privacy Policy
 *
 * This allows:
 * https://tejomahima-prathyakshatha.ai.studio/privacy.html
 *
 * The file is located at:
 * F:\777\public\privacy.html
 */
app.get('/privacy.html', (req, res) => {
  const privacyPath = path.join(process.cwd(), 'public', 'privacy.html');
  res.sendFile(privacyPath);
});

// Health Check API
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'TMP Church Backend',
  });
});

// AI Devotional Generation Endpoint
app.post('/api/generate-devotional', async (req, res) => {
  try {
    const { reference, verse } = req.body || {};
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      try {
        const { GoogleGenAI } = await import('@google/genai');

        const ai = new GoogleGenAI({
          apiKey,
        });

        const prompt = `You are an anointed Pastor at Tejomahima Prathyakshatha Ministries (TMP Church). Given this Bible promise verse: "${verse}" (${reference}), generate a short, uplifting, faith-filled Daily Promise Devotional Reflection (2-3 sentences).

CRITICAL RULE: The response MUST BE 100% STRICTLY IN TELUGU ONLY (à°¤à±†à°²à±à°—à± à°­à°¾à°·à°²à±‹ à°®à°¾à°¤à±à°°à°®à±‡ à°¸à°®à°¾à°§à°¾à°¨à°‚ à°°à°¾à°¯à°‚à°¡à°¿).

Do NOT include any English words or translations.

Speak as a caring pastor blessing the church member for today.`;

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
        });

        const devotional = response.text?.trim();

        if (devotional) {
          return res.json({
            success: true,
            devotional,
          });
        }
      } catch (geminiError) {
        console.error(
          'Gemini API call failed, using fallback Telugu devotional:',
          geminiError
        );
      }
    }

    // Default inspirational Telugu devotional reflections
    const defaultDevotionals = [
      `à°ˆ à°µà°¾à°—à±à°¦à°¾à°¨à°®à± à°ªà±à°°à°•à°¾à°°à°‚ à°¦à±‡à°µà±à°¡à± à°®à±€à°•à± à°¸à°•à°² à°®à±‡à°²à±à°²à°¨à± à°…à°¨à±à°—à±à°°à°¹à°¿à°‚à°šà±à°¨à± à°—à°¾à°•. à°¨à±‡à°¡à± à°®à±€à°°à± à° à°­à°¯à°®à± à°²à±‡à°•à±à°‚à°¡à°¾ à°†à°¯à°¨ à°•à±ƒà°ªà°²à±‹ à°¬à°²à°‚à°—à°¾ à°¨à°¿à°²à°¬à°¡à°‚à°¡à°¿. à°¯à±‡à°¸à±à°•à±à°°à±€à°¸à±à°¤à± à°¨à°¾à°®à°®à±à°²à±‹ à°®à±€à°•à± à°œà°¯à°®à± à°•à°²à±à°—à±à°¨à± à°—à°¾à°•!`,

      `à°¦à±‡à°µà±à°¨à°¿ à°µà°¾à°—à±à°¦à°¾à°¨à°®à±à°²à± à°Žà°¨à±à°¨à°¡à±‚ à°®à°¾à°°à°µà±, à°†à°¯à°¨ à°®à°¾à°Ÿ à°¨à°®à±à°®à°¦à°—à°¿à°¨à°¦à°¿. à°®à±€ à°œà±€à°µà°¿à°¤à°‚à°²à±‹ à°Žà°Ÿà±à°µà°‚à°Ÿà°¿ à°•à°·à±à°Ÿà°¾à°²à± à°‰à°¨à±à°¨à°¾ à°†à°¯à°¨ à°¸à±à°µà°¯à°‚à°—à°¾ à°®à°¿à°®à±à°®à°²à±à°¨à°¿ à°¨à°¡à°¿à°ªà°¿à°¸à±à°¤à°¾à°°à±. à°µà°¿à°¶à±à°µà°¾à°¸à°‚à°¤à±‹ à°†à°¯à°¨à°¨à± à°†à°°à°¾à°§à°¿à°‚à°šà°‚à°¡à°¿!`,

      `à°ˆ à°°à±‹à°œà± à°¦à±‡à°µà±à°¡à± à°®à±€à°¤à±‹ à°®à°¾à°Ÿà±à°²à°¾à°¡à±à°¤à±à°¨à±à°¨à°¾à°°à±. à°†à°¯à°¨ à°¦à°¿à°µà±à°¯à°®à±ˆà°¨ à°¸à°®à°¾à°§à°¾à°¨à°®à± à°®à°°à°¿à°¯à± à°†à°¶à±€à°°à±à°µà°¾à°¦à°®à± à°®à±€ à°—à±ƒà°¹à°®à±à°¨à± à°†à°µà°°à°¿à°‚à°šà±à°¨à± à°—à°¾à°•. à°ªà°°à°¿à°¶à±à°¦à±à°§à°¾à°¤à±à°® à°¦à±‡à°µà±à°¡à± à°®à±€à°•à± à°¸à°®à°¸à±à°¤ à°µà°¿à°·à°¯à°‚à°²à±‹à°¨à±‚ à°¤à±‹à°¡à±ˆà°¯à±à°‚à°¡à±à°¨à±.`,
    ];

    const randomIndex = Math.floor(
      Math.random() * defaultDevotionals.length
    );

    return res.json({
      success: true,
      devotional: defaultDevotionals[randomIndex],
    });
  } catch (error) {
    console.error('Error generating devotional:', error);

    return res.status(500).json({
      success: false,
      error: 'Failed to generate devotional',
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
      },
      appType: 'spa',
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');

    // Serve static files from dist
    app.use(express.static(distPath));

    // SPA fallback
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Server running on http://0.0.0.0:${PORT}`
    );
  });
}

startServer();
