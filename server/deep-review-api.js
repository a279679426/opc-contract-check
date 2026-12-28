import { DEEP_REVIEW_PATH, MAX_DEEP_REVIEW_CHARS } from '../src/deep-review-config.js';
import { requestModelReview, ReviewError } from './model-review.js';

const MAX_BODY_BYTES = 224 * 1024;
const TIMEOUT_MS = 90_000;

function sendJson(response, status, value) {
  if (response.destroyed) return;
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(JSON.stringify(value));
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    request.on('data', (chunk) => {
      if (size > MAX_BODY_BYTES) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        chunks.length = 0;
        reject(new ReviewError(413, '发送文本太长，请缩小范围后重试。'));
      } else {
        chunks.push(chunk);
      }
    });
    request.on('end', () => {
      if (size > MAX_BODY_BYTES) return;
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new ReviewError(400, '无法读取审查请求，请刷新页面重试。'));
      }
    });
    request.on('error', reject);
  });
}

function isLocalHost(host) {
  return /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host ?? '');
}

function validateRequest(payload, configuredKey) {
  if (payload?.consent !== true) throw new ReviewError(400, '请先确认允许把这份合同发往阿里云百炼。');
  const { text, apiKey } = payload;
  if (typeof text !== 'string' || text.trim().length < 20 || !/\p{Script=Han}/u.test(text)) {
    throw new ReviewError(400, '请提供至少 20 字的中文合同正文。');
  }
  if (text.length > MAX_DEEP_REVIEW_CHARS) throw new ReviewError(413, 'AI 深度审查最多支持 3 万字，请缩小范围后重试。');
  const key = typeof apiKey === 'string' && apiKey.trim() ? apiKey.trim() : configuredKey;
  if (!key) throw new ReviewError(400, '请输入北京地域的阿里云百炼 API Key。');
  if (!/^[A-Za-z0-9_-]{12,200}$/.test(key)) throw new ReviewError(400, 'API Key 格式有误，请检查后重试。');
  return { text, key };
}

export function deepReviewPlugin({ apiKey = '', model = 'qwen-plus', fetchImpl = fetch } = {}) {
  let active = false;
  const register = (server) => {
    server.middlewares.use(async (request, response, next) => {
      const path = request.url?.split('?')[0];
      if (path !== DEEP_REVIEW_PATH) return next();
      const host = request.headers.host;
      if (!isLocalHost(host)) return sendJson(response, 403, { error: '深度审查仅接受本机工作台请求。' });
      if (request.method === 'GET') return sendJson(response, 200, { configured: Boolean(apiKey) });
      if (request.method !== 'POST') return sendJson(response, 405, { error: '不支持此请求方法。' });
      if (request.headers.origin !== `http://${host}` || !/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) {
        return sendJson(response, 403, { error: '请在本机工作台内发起深度审查。' });
      }
      if (active) return sendJson(response, 409, { error: '另一份 AI 审查正在进行，请稍后重试。' });

      active = true;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
      const abort = () => controller.abort();
      response.once('close', abort);
      try {
        const payload = await readJson(request);
        const input = validateRequest(payload, apiKey);
        if (controller.signal.aborted) return sendJson(response, 408, { error: '审查请求已超时，请重试。' });
        const result = await requestModelReview({ ...input, model, signal: controller.signal, fetchImpl });
        sendJson(response, 200, result);
      } catch (error) {
        if (error instanceof ReviewError) return sendJson(response, error.status, { error: error.message });
        sendJson(response, 500, { error: '本机审查服务出现错误，请重试。' });
      } finally {
        active = false;
        clearTimeout(timeout);
        response.removeListener('close', abort);
      }
    });
  };
  return { name: 'contract-deep-review', configureServer: register, configurePreviewServer: register };
}
