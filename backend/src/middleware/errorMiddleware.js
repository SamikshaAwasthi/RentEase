function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

function safeDiagnosticText(value) {
  let text = String(value || '');
  for (const [key, secret] of Object.entries(process.env)) {
    if (secret && /(password|secret|token|credential|api[_-]?key|upi|database_url)/i.test(key)) {
      text = text.split(secret).join('[redacted]');
    }
  }
  return text
    .replace(/postgres(?:ql)?:\/\/[^\s"'<>]+/gi, '[redacted connection string]')
    .replace(/\bBearer\s+[^\s,;]+/gi, 'Bearer [redacted]')
    .replace(/\b(password|token|secret|api[_-]?key)\s*([=:])\s*[^\s,;]+/gi, '$1$2[redacted]');
}

function errorHandler(error, req, res, _next) {
  const statusCode = error.statusCode || error.status || 500;
  let message = statusCode === 500 ? 'Internal server error' : error.message;

  if (statusCode === 500) {
    if ((process.env.NODE_ENV || 'development') === 'development') {
      const route = `${req.baseUrl || ''}${req.route?.path || req.path}`;
      const diagnostic = {
        method: req.method,
        route,
        status: statusCode,
        code: /^[A-Z0-9]{2,10}$/.test(String(error.code || '')) ? error.code : undefined,
        message: safeDiagnosticText(error.message || 'No error message provided.'),
        stack: safeDiagnosticText(error.stack || ''),
      };
      console.error('API request failed.', diagnostic);
    } else {
      console.error('Request failed with an internal server error.');
    }
  }

  if (error.type === 'entity.parse.failed') {
    message = 'Request body must contain valid JSON.';
  }

  res.status(statusCode).json({
    status: 'error',
    message,
  });
}

module.exports = { notFound, errorHandler, safeDiagnosticText };
