import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  createWorkspaceInDb,
  deleteWorkspaceInDb,
  getOrCreateUser,
  getPublicPortfolioBySlug,
  listWorkspacesForUser,
  saveWorkspaceInDb,
} from './src/db/repository.ts';
import {
  AuthConflictError,
  loginEmailAccount,
  registerEmailAccount,
  revokeSessionTokenInDb,
} from './src/db/authRepo.ts';
import {
  createRateLimiter,
  isLocalSessionToken,
  validateLoginInput,
  validateRegistrationInput,
} from './src/lib/passwordAuth.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const authRateLimiter = createRateLimiter({ maxAttempts: 25, windowMs: 15 * 60 * 1000 });

function getClientKey(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  const ip = typeof fwd === 'string' ? fwd.split(',')[0].trim() : req.ip || 'unknown';
  return ip || 'unknown';
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Email + Password authentication backed by Cloud SQL PostgreSQL (works on any domain)
  app.post('/api/auth/register', async (req, res) => {
    if (!authRateLimiter.check(`reg:${getClientKey(req)}`)) {
      res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' });
      return;
    }
    const check = validateRegistrationInput(req.body ?? {});
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }
    try {
      const result = await registerEmailAccount({
        name: check.name,
        email: check.email,
        password: check.password,
      });
      res.status(201).json({
        token: result.token,
        user: {
          uid: result.user.uid,
          email: result.user.email,
          displayName: result.user.name,
          photoURL: result.user.avatarUrl || null,
          provider: 'email',
        },
      });
    } catch (error: unknown) {
      if (error instanceof AuthConflictError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      const message = error instanceof Error ? error.message : 'Erro ao criar conta.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    if (!authRateLimiter.check(`login:${getClientKey(req)}`)) {
      res.status(429).json({ error: 'Muitas tentativas de login. Aguarde alguns minutos e tente novamente.' });
      return;
    }
    const check = validateLoginInput(req.body ?? {});
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }
    try {
      const result = await loginEmailAccount({ email: check.email, password: check.password });
      if (!result) {
        res.status(401).json({ error: 'E-mail ou senha incorretos.' });
        return;
      }
      res.json({
        token: result.token,
        user: {
          uid: result.user.uid,
          email: result.user.email,
          displayName: result.user.name,
          photoURL: result.user.avatarUrl || null,
          provider: 'email',
        },
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao autenticar.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/auth/logout', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice('Bearer '.length).trim();
      if (isLocalSessionToken(token)) {
        await revokeSessionTokenInDb(token);
      }
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    res.json({
      user: {
        uid: req.user!.uid,
        email: req.user!.email ?? null,
        displayName: req.user!.name ?? null,
        photoURL: req.user!.picture ?? null,
        provider: req.user!.provider ?? 'google',
      },
    });
  });

  // Authenticated user profile + workspaces bootstrap
  app.get('/api/me/workspaces', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const name = req.user!.name ?? '';
      const picture = req.user!.picture ?? '';
      const user = await getOrCreateUser(uid, email, name, picture);
      const userWorkspaces = await listWorkspacesForUser(uid);
      res.json({ user, workspaces: userWorkspaces });
    } catch (error: unknown) {
      console.error('GET /api/me/workspaces error:', error);
      const message = error instanceof Error ? error.message : 'Erro interno ao buscar workspaces.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/workspaces', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      await getOrCreateUser(uid, email, req.user!.name, req.user!.picture);
      const name = typeof req.body?.name === 'string' && req.body.name.trim() ? req.body.name.trim() : 'Novo Workspace';
      const mode = req.body?.mode === 'empty' ? 'empty' : 'seeded';
      const created = await createWorkspaceInDb(uid, name, mode);
      res.status(201).json({ workspace: created });
    } catch (error: unknown) {
      console.error('POST /api/workspaces error:', error);
      const message = error instanceof Error ? error.message : 'Erro ao criar workspace.';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/workspaces/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const wsId = Number(req.params.id);
      if (!Number.isInteger(wsId) || wsId <= 0) {
        res.status(400).json({ error: 'ID de workspace inválido.' });
        return;
      }
      const saved = await saveWorkspaceInDb(uid, wsId, req.body);
      res.json({ workspace: saved });
    } catch (error: unknown) {
      console.error('PUT /api/workspaces/:id error:', error);
      const message = error instanceof Error ? error.message : 'Erro ao salvar workspace.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/workspaces/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const wsId = Number(req.params.id);
      if (!Number.isInteger(wsId) || wsId <= 0) {
        res.status(400).json({ error: 'ID de workspace inválido.' });
        return;
      }
      await deleteWorkspaceInDb(uid, wsId);
      res.json({ ok: true });
    } catch (error: unknown) {
      console.error('DELETE /api/workspaces/:id error:', error);
      const message = error instanceof Error ? error.message : 'Erro ao excluir workspace.';
      res.status(500).json({ error: message });
    }
  });

  // Public portfolio lookup by slug (explicitly public route)
  app.get('/api/public/portfolio/:slug', async (req, res) => {
    try {
      const slug = String(req.params.slug || '').trim();
      const dbRow = await getPublicPortfolioBySlug(slug);
      if (dbRow) {
        res.json({
          item: {
            id: String(dbRow.id),
            category: dbRow.category,
            title: dbRow.title,
            summary: dbRow.summary,
            mediaUrls: dbRow.mediaUrlsJson ?? [],
            model3dPreset: dbRow.model3dPreset || undefined,
            beforeAfter: dbRow.beforeAfterJson ?? null,
            softwares: dbRow.softwaresJson ?? [],
            specsText: dbRow.specsText,
            videoEmbedUrl: dbRow.videoEmbedUrl || undefined,
            isPublic: dbRow.isPublic,
            slug: dbRow.slug,
            isTemplateSeed: dbRow.isTemplateSeed,
          },
        });
        return;
      }
      const { createSeededWorkspace } = await import('./src/data/seedData.ts');
      const seededItem =
        createSeededWorkspace('ws-public', 'Vitrine Pública').portfolioItems.find(
          (p) => p.isPublic && (p.slug === slug || p.id === slug),
        ) ?? null;
      if (!seededItem) {
        res.status(404).json({ error: 'Projeto não encontrado ou privado.' });
        return;
      }
      res.json({ item: seededItem });
    } catch (error: unknown) {
      console.error('GET /api/public/portfolio/:slug error:', error);
      res.status(500).json({ error: 'Erro ao carregar item público.' });
    }
  });

  // Server-side ENEM Essay Grading via Gemini Interactions API (gemini-4-hydrogen)
  app.post('/api/study/grade-essay', async (req, res) => {
    try {
      const theme = typeof req.body?.theme === 'string' ? req.body.theme.trim() : '';
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';

      if (!theme || text.length < 120) {
        res.status(400).json({
          error: 'Informe o tema e escreva pelo menos 120 caracteres na redação para receber uma correção completa.',
        });
        return;
      }
      if (text.length > 15000) {
        res.status(400).json({ error: 'A redação excedeu o limite máximo de 15.000 caracteres.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Chave de IA não configurada no servidor (Settings > Secrets). Você pode usar a Análise Estrutural Local (Rubrica INEP) imediatamente.',
        });
        return;
      }

      const systemInstruction =
        'Você é um avaliador oficial da banca INEP/ENEM especializado em redações dissertativo-argumentativas de nota 1000. ' +
        'Avalie rigorosamente o texto segundo as 5 Competências oficiais do ENEM (cada competência com nota múltipla de 40: 0, 40, 80, 120, 160 ou 200; total 0 a 1000). ' +
        'Forneça feedback detalhado em português do Brasil, indicando acertos concretos, desvios gramaticais ou argumentativos, verificação dos 5 elementos da Competência 5 (Agente, Ação, Meio/Modo, Finalidade, Detalhamento) e pontos claros de melhoria com sugestão prática de reescrita.';

      const userPrompt =
        `Tema proposto: ${theme}\n` +
        (title ? `Título da redação: ${title}\n` : '') +
        `\nTexto da redação:\n${text}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: systemInstruction,
        input: userPrompt,
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              totalScore: { type: 'integer', description: 'Soma das 5 competências (0 a 1000, múltiplo de 20).' },
              summaryFeedback: { type: 'string', description: 'Parecer geral claro e motivador em 2 a 3 frases.' },
              competencies: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string', description: 'c1, c2, c3, c4 ou c5' },
                    title: { type: 'string' },
                    score: { type: 'integer', description: '0, 40, 80, 120, 160 ou 200' },
                    status: { type: 'string', description: 'Excelente, Bom, Atenção ou Crítico' },
                    strengths: { type: 'string' },
                    improvements: { type: 'string' },
                  },
                  required: ['id', 'title', 'score', 'status', 'strengths', 'improvements'],
                },
              },
              c5Checklist: {
                type: 'object',
                properties: {
                  agente: { type: 'boolean' },
                  acao: { type: 'boolean' },
                  meioModo: { type: 'boolean' },
                  finalidade: { type: 'boolean' },
                  detalhamento: { type: 'boolean' },
                },
                required: ['agente', 'acao', 'meioModo', 'finalidade', 'detalhamento'],
              },
              strengthsList: { type: 'array', items: { type: 'string' } },
              improvementPoints: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    area: { type: 'string' },
                    issue: { type: 'string' },
                    suggestion: { type: 'string' },
                  },
                  required: ['area', 'issue', 'suggestion'],
                },
              },
              rewriteTip: { type: 'string', description: 'Exemplo prático de reescrita melhorada de 1 período ou conclusão.' },
            },
            required: [
              'totalScore',
              'summaryFeedback',
              'competencies',
              'c5Checklist',
              'strengthsList',
              'improvementPoints',
              'rewriteTip',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'A IA retornou uma resposta vazia. Tente novamente.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        correction: {
          ...parsed,
          source: 'ai',
          correctedAt: new Date().toISOString(),
        },
      });
    } catch (error: unknown) {
      console.error('POST /api/study/grade-essay error:', error);
      const message = error instanceof Error ? error.message : 'Erro ao processar correção da redação.';
      res.status(500).json({ error: message });
    }
  });

  // Mount Vite middleware in development, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MN Organiza rodando em http://0.0.0.0:${PORT}`);
  });
}

startServer();
