import { AppError } from '../shared/errors.js';

// Controllers translate HTTP transport only; services own policy and transactions.
export const respond = (handler, status = 200) => async (req, res) => {
  const data = await handler(req);
  res.status(status).json({ data });
};
export function input(req) {
  if (req.is('multipart/form-data')) {
    try { return JSON.parse(req.body.payload); }
    catch { throw new AppError(400, 'INVALID_JSON', 'Multipart payload must be a JSON object'); }
  }
  return req.body;
}
export function sessionDto(session) {
  return { access_token: session.access_token, refresh_token: session.refresh_token,
    expires_at: session.expires_at, token_type: session.token_type };
}
export function privateResponse(_req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
}
