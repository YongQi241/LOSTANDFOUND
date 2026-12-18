import { Router } from 'express';
import multer from 'multer';
import { rateLimit } from 'express-rate-limit';
import { ensure } from '../shared/errors.js';
import { respond, input, sessionDto, privateResponse } from './controllers.js';

export function routes(services, { rateLimits = true, notifications = true } = {}) {
  const router = Router();
  const { auth, posts, claims, contact, moderation, catalog, integrations } = services;
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5242880, files: 5, fieldSize: 65536, fields: 1, parts: 6 } });
  const loginLimit = rateLimits ? rateLimit({ windowMs: 900000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false }) : (_req, _res, next) => next();
  const schoolLimit = rateLimits ? rateLimit({ windowMs: 3600000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false }) : (_req, _res, next) => next();
  const authenticated = async (req, res, next) => {
    const header = req.get('authorization');
    ensure(header?.startsWith('Bearer '), 401, 'TOKEN_REQUIRED');
    req.token = header.slice(7);
    req.actor = await auth.authenticate(req.token);
    res.set('Cache-Control', 'no-store');
    next();
  };
  router.post('/auth/register', privateResponse, loginLimit, respond(req => auth.register(req.body), 201));
  router.post('/auth/login', privateResponse, loginLimit, respond(async req => sessionDto(await auth.login(req.body))));
  router.post('/auth/refresh', privateResponse, loginLimit, respond(async req => sessionDto(await auth.refresh(req.body))));
  router.post('/auth/resend', privateResponse, loginLimit, respond(req => auth.resend(req.body)));
  router.post('/auth/confirm', privateResponse, loginLimit, respond(req => auth.confirm(req.body)));
  router.get('/auth/confirm', privateResponse, loginLimit, respond(req => auth.confirm(req.query)));
  router.post('/auth/logout', authenticated, respond(req => auth.logout(req.actor, req.token)));
  router.get('/auth/me', authenticated, respond(req => ({ user_id: req.actor.user_id, full_name: req.actor.full_name,
    role: req.actor.role, status: req.actor.status, is_verified: req.actor.is_verified, notifications_enabled: notifications })));

  router.get('/posts', privateResponse, respond(req => posts.list(req.query)));
  router.get('/posts/:id', privateResponse, respond(req => posts.read(null, req.params.id)));
  router.post('/posts', authenticated, upload.array('images', 5), respond(req => posts.create(req.actor, input(req), req.files), 201));
  router.put('/posts/:id', authenticated, upload.array('images', 5), respond(req => posts.update(req.actor, req.params.id, input(req), req.files)));
  router.patch('/posts/:id', authenticated, respond(req => posts.updateTitle(req.actor, req.params.id, req.body)));
  router.post('/posts/:id/resolve', authenticated, respond(req => posts.finish(req.actor, req.params.id, 'RESOLVE')));
  router.delete('/posts/:id', authenticated, respond(req => posts.finish(req.actor, req.params.id, 'DELETE')));
  router.get('/me/posts', authenticated, respond(req => posts.mine(req.actor, req.query)));
  router.get('/me/posts/:id', authenticated, respond(req => posts.read(req.actor, req.params.id, true)));
  router.get('/me/posts/:id/edit-details', authenticated, respond(req => posts.editDetails(req.actor, req.params.id)));

  router.post('/posts/:id/claims', authenticated, upload.array('evidence', 1), respond(req => claims.submit(req.actor, req.params.id, input(req), req.files), 201));
  router.get('/posts/:id/claims', authenticated, respond(req => claims.list(req.actor, req.params.id)));
  router.get('/me/claims', authenticated, respond(req => claims.mine(req.actor, req.query)));
  router.post('/claims/:id/decision', authenticated, respond(req => claims.decide(req.actor, req.params.id, req.body)));
  router.post('/claims/:id/accept', authenticated, respond(req => claims.accept(req.actor, req.params.id, req.body)));
  router.get('/claims/:id/evidence', authenticated, respond(req => claims.evidence(req.actor, req.params.id)));
  router.get('/posts/:id/contact', authenticated, respond(req => contact.read(req.actor, req.params.id, 'post')));
  router.get('/claims/:id/contact', authenticated, respond(req => contact.read(req.actor, req.params.id, 'claim')));
  router.post('/posts/:id/reports', authenticated, respond(req => moderation.report(req.actor, req.params.id, req.body), 201));
  router.get(['/admin/moderation', '/admin/queue'], authenticated, respond(req => moderation.queue(req.actor, req.query)));
  router.get('/admin/users', authenticated, respond(req => moderation.students(req.actor, req.query)));
  router.get('/admin/posts/:id/owner', authenticated, respond(req => moderation.owner(req.actor, req.params.id)));
  router.get('/admin/moderation/:id', authenticated, respond(req => moderation.read(req.actor, req.params.id)));
  router.post('/admin/moderation/:id/decision', authenticated, respond(req => moderation.review(req.actor, req.params.id, req.body)));
  router.post('/admin/users/:id/ban', authenticated, respond(req => moderation.ban(req.actor, req.params.id, req.body)));

  router.get('/categories', respond(() => catalog.list('categories')));
  router.get('/universities', respond(() => catalog.list('universities')));
  router.get('/campuses', respond(() => catalog.list('campuses')));
  router.get('/school-domains', respond(() => catalog.list('domains')));
  router.get('/admin/categories', authenticated, respond(req => catalog.categories(req.actor)));
  router.post('/admin/categories', authenticated, respond(req => catalog.category(req.actor, req.body), 201));
  router.put('/admin/categories/:id', authenticated, respond(req => catalog.category(req.actor, req.body, req.params.id)));
  router.post('/school-requests', schoolLimit, respond(req => catalog.school(req.body), 201));
  router.get('/admin/school-requests', authenticated, respond(req => catalog.requests(req.actor, req.query)));
  router.get('/admin/school-requests/:id', authenticated, respond(req => catalog.request(req.actor, req.params.id)));
  router.post('/admin/school-requests/:id/decision', authenticated, respond(req => catalog.decide(req.actor, req.params.id, req.body)));
  router.get('/admin/integration-tasks', authenticated, respond(req => integrations.list(req.actor, req.query)));
  router.post('/admin/integration-tasks/:id/retry', authenticated, respond(req => integrations.retry(req.actor, req.params.id)));
  if (notifications) {
    router.get('/notifications/claim-cancellations', authenticated, respond(req => services.notifications.cancellations(req.actor)));
    router.get('/notifications', authenticated, respond(req => services.notifications.list(req.actor, req.query)));
    router.get('/notifications/unread-count', authenticated, respond(req => services.notifications.unreadCount(req.actor)));
    router.patch('/notifications/:id/read', authenticated, respond(req => services.notifications.read(req.actor, req.params.id)));
  }
  return router;
}
