import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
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

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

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
