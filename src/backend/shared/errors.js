export class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export function ensure(condition, status, code, message = code) {
  if (!condition) throw new AppError(status, code, message);
}
export const missing = value => {
  ensure(value, 404, 'NOT_FOUND');
  return value;
};
export function errorResponse(error, req, res, _next) {
  const codes = {
    '23505': [409, 'ALREADY_EXISTS'], '23503': [422, 'INVALID_REFERENCE'],
    '23514': [422, 'RULE_VIOLATION'], '23502': [422, 'REQUIRED_FIELD'],
    '42501': [403, 'FORBIDDEN'], P0001: [409, 'STATE_CONFLICT'],
    P0002: [404, 'NOT_FOUND'], '40001': [409, 'RETRY_REQUEST'],
    '40P01': [409, 'RETRY_REQUEST'], '55P03': [409, 'RETRY_REQUEST'],
    LIMIT_FILE_SIZE: [413, 'IMAGE_TOO_LARGE'], LIMIT_FILE_COUNT: [422, 'TOO_MANY_IMAGES'],
    LIMIT_UNEXPECTED_FILE: [422, 'UNEXPECTED_FILE'],
  };
  let [status, code] = codes[error.code] ?? [500, 'INTERNAL_ERROR'];
  if (error.name === 'ZodError') [status, code] = [422, 'VALIDATION_ERROR'];
  if (error.type === 'entity.too.large') [status, code] = [413, 'BODY_TOO_LARGE'];
  if (error.type === 'entity.parse.failed') [status, code] = [400, 'INVALID_JSON'];
  if (error instanceof AppError) ({ status, code } = error);
  if (status === 500) process.stderr.write(JSON.stringify({ code, requestId: req.id }) + '\n');
  res.status(status).json({ error: { code, message: error instanceof AppError ? error.message : code, request_id: req.id } });
}
