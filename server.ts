import express from 'express';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import type { Request, Response } from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/career-helper', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        skillsInput?: unknown;
        experience?: unknown;
        district?: unknown;
        targetCategory?: unknown;
      };

      const skillsInput = typeof body.skillsInput === 'string' ? body.skillsInput.trim() : '';
      const experience = typeof body.experience === 'string' ? body.experience.trim().slice(0, 80) : '';
      const district = typeof body.district === 'string' ? body.district.trim().slice(0, 60) : '';
      const targetCategory = typeof body.targetCategory === 'string' ? body.targetCategory.trim().slice(0, 60) : '';

      if (skillsInput.length < 4 || skillsInput.length > 1000) {
        res.status(400).json({
          error: 'Please describe your skills in 4 to 1000 characters (দয়া করে আপনার দক্ষতা সম্পর্কে কমপক্ষে কয়েকটি শব্দ লিখুন)।',
        });
        return;
      }

      const ai = getGeminiClient();

      const prompt = [
        'A Bangladeshi job seeker or freelancer wrote the following description of their skills and background:',
        `Skills & Notes: "${skillsInput}"`,
        experience ? `Experience: "${experience}"` : '',
        district ? `Location/District: "${district}"` : '',
        targetCategory ? `Preferred Category: "${targetCategory}"` : '',
        '',
        'Generate practical, honest, client-ready career materials in BOTH English and natural Bangladeshi Bangla:',
        '1. bioEn: A concise, trustworthy Skill Profile Bio (3-4 sentences, under 600 chars) suitable for Online Work profile.',
        '2. bioBn: Natural, professional Bangla version of the Skill Profile Bio (under 600 chars).',
        '3. cvSummaryEn: A crisp 3-bullet or short paragraph CV Summary in English highlighting core strengths and reliability.',
        '4. cvSummaryBn: Natural Bangla CV Summary highlighting core strengths and reliability.',
        '5. proposalEn: A polite, persuasive short Freelance / Job Application Proposal in English ready to send to a client.',
        '6. proposalBn: A polite, persuasive short Job / Freelance Proposal in natural Bangla ready to send to an employer or client.',
        '7. suggestedCategory: Exactly one of "online-freelancing", "office-general", or "local-skilled".',
        '8. suggestedSubSkill: Best matching specific role title (e.g. "Graphic Design", "Computer Operator", "AC/Fridge Technician").',
        '9. suggestedKeywords: 4 to 6 short skill keywords.',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a practical bilingual (Bangla + English) career coach helping Bangladeshi freelancers, office job seekers, and skilled workers present their skills clearly without buzzwords or exaggeration.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              bioEn: { type: Type.STRING },
              bioBn: { type: Type.STRING },
              cvSummaryEn: { type: Type.STRING },
              cvSummaryBn: { type: Type.STRING },
              proposalEn: { type: Type.STRING },
              proposalBn: { type: Type.STRING },
              suggestedCategory: { type: Type.STRING },
              suggestedSubSkill: { type: Type.STRING },
              suggestedKeywords: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'bioEn',
              'bioBn',
              'cvSummaryEn',
              'cvSummaryBn',
              'proposalEn',
              'proposalBn',
              'suggestedCategory',
              'suggestedSubSkill',
              'suggestedKeywords',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'AI service returned an empty response. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected server error';
      console.error('Gemini Career Helper error:', message);
      const status = message.includes('GEMINI_API_KEY') ? 500 : 502;
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*splat}', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Online Work server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
