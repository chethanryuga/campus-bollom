export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  if (err?.code === 'P2002') {
    const fields = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'field';
    return res.status(409).json({
      error: `A record with that ${fields} already exists.`,
    });
  }

  if (err?.code === 'P2003') {
    return res.status(409).json({
      error: 'Cannot delete this record because other records still depend on it.',
    });
  }

  if (err?.code === 'P2025') {
    return res.status(404).json({
      error: 'Requested record was not found.',
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Malformed JSON request body.',
    });
  }

  if (
    err?.code === 'ECONNREFUSED' ||
    err?.code === 'ENOTFOUND' ||
    err?.code === 'ETIMEDOUT' ||
    err?.code === 'P1000' ||
    err?.code === 'P1001' ||
    err?.code === 'P1002' ||
    err?.code === 'P2021'
  ) {
    return res.status(503).json({
      error:
        err?.code === 'P2021'
          ? 'Database tables are missing. Run "npm.cmd run db:push" and "npm.cmd run db:seed" in /server.'
          : 'PostgreSQL is not reachable. Set DATABASE_URL in server/.env and ensure PostgreSQL is running, then run db:push and db:seed.',
    });
  }

  const status = err?.status || err?.statusCode || 500;
  const message =
    status >= 500
      ? 'An unexpected server error occurred. Please check server logs.'
      : err?.message || 'Request failed.';

  if (status >= 500) {
    console.error('[Server Error]', err);
  }

  res.status(status).json({ error: message });
}
