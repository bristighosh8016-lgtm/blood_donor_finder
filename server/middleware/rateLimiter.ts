import type { NextFunction, Request, Response } from 'express';
import { AppError } from './errorHandler.ts';

interface RateBucket {
  count: number;
  resetAt: number;
}

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  message?: string;
}) {
  const buckets = new Map<string, RateBucket>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = `${req.ip || 'unknown'}:${req.baseUrl || req.path}`;
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || now > existing.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    if (existing.count >= options.maxRequests) {
      const retrySeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retrySeconds));
      next(
        new AppError(
          options.message || 'Too many requests. Please wait a moment before trying again.',
          429,
          'RATE_LIMITED'
        )
      );
      return;
    }

    existing.count += 1;
    next();
  };
}

// Recursively strips MongoDB $-operator keys and prototype pollution keys
function sanitizeValue(input: unknown): unknown {
  if (typeof input === 'string') {
    return input.replace(/\0/g, '');
  }
  if (Array.isArray(input)) {
    return input.map(sanitizeValue);
  }
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      if (key.startsWith('$') || key === '__proto__' || key === 'constructor' || key === 'prototype') {
        continue;
      }
      out[key] = sanitizeValue(val);
    }
    return out;
  }
  return input;
}

export function sanitizeInputs(req: Request, _res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    const cleaned = sanitizeValue(req.query) as Record<string, unknown>;
    for (const key of Object.keys(req.query)) {
      if (!(key in cleaned)) {
        delete (req.query as Record<string, unknown>)[key];
      }
    }
  }
  next();
}

export function corsConfig(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  const appUrl = process.env.APP_URL?.trim();
  const host = req.headers['x-forwarded-host'] || req.headers.host;

  let allowedOrigin: string | null = null;
  if (origin) {
    try {
      const parsedOrigin = new URL(origin);
      const isLocalhost =
        parsedOrigin.hostname === 'localhost' || parsedOrigin.hostname === '127.0.0.1';
      const matchesHost = typeof host === 'string' && parsedOrigin.host === host;
      const matchesAppUrl = Boolean(appUrl && origin.startsWith(appUrl));
      if (isLocalhost || matchesHost || matchesAppUrl) {
        allowedOrigin = origin;
      }
    } catch {
      allowedOrigin = null;
    }
  }

  if (allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
}
