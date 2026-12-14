import registerHandler from '../api/register.js';
import uploadReceiptHandler from '../api/round2/upload-receipt.js';
import recoverHandler from '../api/team/recover.js';
import adminActionHandler, { handleCronDrainRequest } from '../api/admin/action.js';
import pptInitiateHandler from '../api/ppt/initiate.js';
import pptStatusHandler from '../api/ppt/status.js';
import pptUploadHandler from '../api/ppt/upload.js';
import { drainDueSyncJobs } from '../api/_lib/gasClient.js';
import { assertServerWritable } from '../api/_lib/supabaseAdmin.js';

const API_ROUTE_HANDLERS = new Map([
  ['/api/register', registerHandler],
  ['/api/round2/upload-receipt', uploadReceiptHandler],
  ['/api/team/recover', recoverHandler],
  ['/api/admin/action', adminActionHandler],
  ['/api/ppt/initiate', pptInitiateHandler],
  ['/api/ppt/status', pptStatusHandler],
  ['/api/ppt/upload', pptUploadHandler]
]);

const API_SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), screen-wake-lock=(self)'
};

/**
 * Synchronizes Worker env string bindings & secrets onto Node process.env
 * so existing Vercel/Node API modules read credentials identically.
 */
export function syncProcessEnv(env) {
  if (!env || typeof env !== 'object' || typeof process === 'undefined' || !process?.env) {
    return;
  }
  for (const [key, value] of Object.entries(env)) {
    if (typeof value === 'string') {
      process.env[key] = value;
    }
  }
}

function normalizeApiPath(pathname) {
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

function buildNodeCompatRequest(request, url) {
  const headers = {};
  request.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });

  const clientIp =
    headers['cf-connecting-ip'] ||
    (headers['x-forwarded-for'] ? headers['x-forwarded-for'].split(',')[0].trim() : '') ||
    headers['x-real-ip'] ||
    'unknown';

  return {
    method: request.method.toUpperCase(),
    url: `${url.pathname}${url.search}`,
    headers,
    socket: { remoteAddress: clientIp },
    async *[Symbol.asyncIterator]() {
      if (!request.body) return;
      const reader = request.body.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value && value.byteLength > 0) {
            yield Buffer.from(value.buffer, value.byteOffset, value.byteLength);
          }
        }
      } finally {
        reader.releaseLock();
      }
    }
  };
}

function applyApiSecurityHeaders(headers) {
  for (const [key, value] of Object.entries(API_SECURITY_HEADERS)) {
    if (!headers.has(key)) {
      headers.set(key, value);
    }
  }
  if (!headers.has('Cache-Control')) {
    headers.set('Cache-Control', 'no-store');
  }
}

async function runExpressStyleHandler(handler, request, url) {
  const req = buildNodeCompatRequest(request, url);
  const responseHeaders = new Headers();
  let statusCode = 200;
  let resolved = false;
  let responseValue = null;

  const finalize = (body) => {
    if (resolved) return responseValue;
    resolved = true;
    applyApiSecurityHeaders(responseHeaders);
    const responseBody = statusCode === 204 || statusCode === 304 ? null : body;
    responseValue = new Response(responseBody, {
      status: statusCode,
      headers: responseHeaders
    });
    return responseValue;
  };

  const res = {
    get statusCode() {
      return statusCode;
    },
    set statusCode(code) {
      statusCode = Number(code) || 200;
    },
    setHeader(name, value) {
      if (Array.isArray(value)) {
        responseHeaders.delete(String(name));
        for (const item of value) {
          responseHeaders.append(String(name), String(item));
        }
      } else {
        responseHeaders.set(String(name), String(value));
      }
      return res;
    },
    getHeader(name) {
      return responseHeaders.get(String(name));
    },
    status(code) {
      statusCode = Number(code) || 200;
      return res;
    },
    json(payload) {
      if (!responseHeaders.has('Content-Type')) {
        responseHeaders.set('Content-Type', 'application/json; charset=utf-8');
      }
      return finalize(JSON.stringify(payload));
    },
    send(payload) {
      if (payload instanceof Uint8Array || (typeof Buffer !== 'undefined' && Buffer.isBuffer(payload))) {
        if (!responseHeaders.has('Content-Type')) {
          responseHeaders.set('Content-Type', 'application/octet-stream');
        }
        const bytes = new Uint8Array(payload.buffer, payload.byteOffset, payload.byteLength);
        return finalize(bytes);
      }
      if (payload && typeof payload === 'object') {
        return res.json(payload);
      }
      if (!responseHeaders.has('Content-Type')) {
        responseHeaders.set('Content-Type', 'text/plain; charset=utf-8');
      }
      return finalize(payload === undefined || payload === null ? '' : String(payload));
    },
    end(payload) {
      if (payload !== undefined) {
        return res.send(payload);
      }
      return finalize(null);
    }
  };

  const handlerResult = await handler(req, res);
  if (responseValue instanceof Response) {
    return responseValue;
  }
  if (handlerResult instanceof Response) {
    return handlerResult;
  }
  return finalize(null);
}

/**
 * Main Cloudflare Worker HTTP handler for /api/* routes & static asset fallback.
 */
export async function handleWorkerFetch(request, env = {}, _ctx, { routeMap = API_ROUTE_HANDLERS } = {}) {
  syncProcessEnv(env);

  const url = new URL(request.url);
  const apiPath = normalizeApiPath(url.pathname);

  if (apiPath === '/_vercel' || apiPath.startsWith('/_vercel/')) {
    return new Response(null, {
      status: 204,
      headers: {
        ...API_SECURITY_HEADERS,
        'Cache-Control': 'public, max-age=300'
      }
    });
  }

  if (apiPath.startsWith('/api/')) {
    const handler = routeMap.get(apiPath);
    if (!handler) {
      return new Response(
        JSON.stringify({ success: false, error: `Unknown API route: ${apiPath}` }),
        {
          status: 404,
          headers: {
            ...API_SECURITY_HEADERS,
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store'
          }
        }
      );
    }

    try {
      return await runExpressStyleHandler(handler, request, url);
    } catch (err) {
      console.error(JSON.stringify({
        message: 'worker_api_unhandled_error',
        path: apiPath,
        method: request.method,
        error: err instanceof Error ? err.message : String(err)
      }));
      const status = Number(err?.status) || 500;
      return new Response(
        JSON.stringify({
          success: false,
          error: status >= 500 ? 'Internal server error processing API request.' : (err?.message || 'Request failed.')
        }),
        {
          status,
          headers: {
            ...API_SECURITY_HEADERS,
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store'
          }
        }
      );
    }
  }

  if (env?.ASSETS && typeof env.ASSETS.fetch === 'function') {
    const assetRes = await env.ASSETS.fetch(request);
    const headers = new Headers(assetRes.headers);
    for (const [key, value] of Object.entries(API_SECURITY_HEADERS)) {
      if (!headers.has(key)) headers.set(key, value);
    }
    if (url.pathname.startsWith('/our_department') && !headers.has('X-Robots-Tag')) {
      headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    }
    return new Response(assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers
    });
  }

  return new Response('Not Found', { status: 404 });
}

/**
 * Cloudflare Worker scheduled Cron Trigger (0 1 * * * UTC -> 06:30 IST).
 */
export async function handleWorkerScheduled(_controller, env = {}, _ctx, {
  cronHandler = handleCronDrainRequest,
  drainFn = drainDueSyncJobs,
  assertWritableFn = assertServerWritable
} = {}) {
  syncProcessEnv(env);
  const cronSecret = env?.CRON_SECRET || process.env?.CRON_SECRET || '';
  if (cronSecret) {
    return cronHandler({
      authHeader: `Bearer ${cronSecret}`,
      cronSecret,
      assertWritableFn,
      drainFn
    });
  }
  assertWritableFn('Cron sync drain');
  const summary = await drainFn({ limit: 8 });
  const ok = !summary?.skipped && Number(summary?.failed || 0) === 0;
  return {
    status: ok ? 200 : 502,
    body: { success: ok, mode: 'cron_drain', ...summary }
  };
}

export default {
  async fetch(request, env, ctx) {
    return handleWorkerFetch(request, env, ctx);
  },
  async scheduled(controller, env, ctx) {
    const task = handleWorkerScheduled(controller, env, ctx);
    if (ctx && typeof ctx.waitUntil === 'function') {
      ctx.waitUntil(task);
    } else {
      await task;
    }
  }
};
