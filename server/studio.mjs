import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { openStudioDatabase } from './database.mjs';

const slug = '[a-z0-9-]{1,50}';
const pluginPage = new RegExp('^/plugins/(' + slug + ')$');
const pluginApi = new RegExp('^/api/plugins/(' + slug + ')$');
const savedApi = new RegExp('^/api/saved/(' + slug + ')$');
const staticPath = /^\/(?:assets\/[\w.-]+|media\/(?:ui|audio)\/[\w.-]+|fonts\/[\w.-]+|favicon\.png)$/;
const pages = new Set(['/', '/plugins', '/listen', '/saved', '/faq', '/support', '/privacy']);
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2',
  '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg',
  '.txt': 'text/plain; charset=utf-8',
};

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function json(response, value, status = 200) {
  response.setHeader('Cache-Control', 'no-store');
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(value));
}

function visitorId(request) {
  return /(?:^|;\s*)packaudio_saved=([a-f0-9]{64})(?=;|$)/.exec(request.headers.cookie ?? '')?.[1];
}

async function savedValue(request) {
  if (request.headers.origin !== 'http://' + request.headers.host) {
    throw new RequestError(403, 'Open PackAudio in the same browser tab to update your list.');
  }
  const type = request.headers['content-type']?.split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') throw new RequestError(415, 'Send JSON to update your list.');
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 2048) {
      request.resume();
      throw new RequestError(413, 'This request is too large.');
    }
    chunks.push(chunk);
  }
  let data;
  try {
    data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new RequestError(400, 'Send a valid JSON object.');
  }
  if (!data || typeof data.saved !== 'boolean' || Object.keys(data).length !== 1) {
    throw new RequestError(400, 'Choose whether to save or remove the plugin.');
  }
  return data.saved;
}

async function api(db, request, response, url) {
  const path = url.pathname;
  const visitor = visitorId(request);
  if (request.method === 'GET' && path === '/api/plugins') {
    const query = (url.searchParams.get('q') ?? '').trim();
    const category = url.searchParams.get('category') ?? '';
    if (query.length > 80) throw new RequestError(400, 'Use up to 80 characters in search.');
    if (category && !db.categories.some(({ id }) => id === category)) {
      throw new RequestError(400, 'Choose a category from the catalogue.');
    }
    return json(response, { plugins: db.search(query, category), categories: db.categories });
  }

  if (request.method === 'GET' && path === '/api/saved') {
    return json(response, { plugins: db.saved(visitor) });
  }

  const detail = pluginApi.exec(path);
  if (detail && request.method === 'GET') {
    const plugin = db.plugin(detail[1]);
    if (!plugin) throw new RequestError(404, 'Plugin not found.');
    return json(response, { plugin, saved: db.saved(visitor).some(({ id }) => id === plugin.id) });
  }

  const save = savedApi.exec(path);
  if (save && request.method === 'PUT') {
    const value = await savedValue(request);
    const result = db.setSaved(visitor, save[1], value);
    if (!result) throw new RequestError(404, 'Plugin not found.');
    if (result.cookie) {
      response.setHeader('Set-Cookie', 'packaudio_saved=' + result.cookie + '; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax');
    }
    return json(response, { saved: result.saved });
  }
  throw new RequestError(404, 'API route not found.');
}

async function serveFile(request, response, filename, status) {
  let info;
  try {
    info = await stat(filename);
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
  }
  const extension = extname(filename);
  if (!info?.isFile() || !mime[extension]) throw new RequestError(404, 'File not found.');
  const headers = { 'Content-Type': mime[extension], 'Content-Length': info.size };
  let streamOptions;
  if (extension === '.mp3') {
    headers['Accept-Ranges'] = 'bytes';
    const range = request.headers.range;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      const start = match?.[1] ? Number(match[1]) : Math.max(0, info.size - Number(match?.[2]));
      const end = match?.[1] && match[2] ? Math.min(Number(match[2]), info.size - 1) : info.size - 1;
      if (!match || (!match[1] && !match[2]) || !Number.isSafeInteger(start) || start > end || start >= info.size) {
        response.writeHead(416, { 'Content-Range': 'bytes */' + info.size });
        return response.end();
      }
      headers['Content-Length'] = end - start + 1;
      headers['Content-Range'] = `bytes ${start}-${end}/${info.size}`;
      status = 206;
      streamOptions = { start, end };
    }
  }
  response.writeHead(status, headers);
  if (request.method === 'HEAD') return response.end();
  await pipeline(createReadStream(filename, streamOptions), response);
}

export function createStudio({ filename, assetRoot }) {
  const db = openStudioDatabase(filename);
  const server = createServer(async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'same-origin');
    response.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    let isApi = false;
    try {
      const url = new URL(request.url, 'http://packaudio.internal');
      const path = url.pathname;
      isApi = path.startsWith('/api/');
      if (isApi) return await api(db, request, response, url);
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.setHeader('Allow', 'GET, HEAD');
        throw new RequestError(405, 'Method not allowed.');
      }
      if (staticPath.test(path)) return await serveFile(request, response, join(assetRoot, path), 200);
      if (/^\/(?:assets|media|fonts)\//.test(path)) throw new RequestError(404, 'File not found.');
      const detail = pluginPage.exec(path);
      const status = pages.has(path) || (detail && db.plugin(detail[1])) ? 200 : 404;
      await serveFile(request, response, join(assetRoot, 'index.html'), status);
    } catch (error) {
      if (response.destroyed) return;
      if (response.headersSent) return response.destroy();
      const status = error instanceof RequestError ? error.status : 500;
      if (status === 500) console.error('PackAudio request failed:', error);
      const message = status === 500 ? 'PackAudio could not complete this request.' : error.message;
      if (isApi) return json(response, { error: message }, status);
      response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end(request.method === 'HEAD' ? undefined : message);
    }
  });
  server.on('close', () => db.close());
  return server;
}
