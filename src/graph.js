// Meta Graph API client — fetch wrapper + Page Token caching + default id resolution.
// stderr-only logging (stdio transport reserves stdout for MCP protocol frames).

const BASE = () => `https://graph.facebook.com/${process.env.META_API_VERSION || 'v21.0'}`;

export class GraphError extends Error {
  constructor(err, path) {
    const msg = `[Graph ${err.code ?? '?'}] ${err.message ?? 'unknown'} (path=${path}, trace=${err.fbtrace_id ?? '-'})`;
    super(msg);
    this.name = 'GraphError';
    this.code = err.code;
    this.type = err.type;
    this.fbtrace_id = err.fbtrace_id;
  }
}

function systemToken() {
  const t = process.env.META_SYSTEM_TOKEN;
  if (!t) throw new Error('META_SYSTEM_TOKEN not set — put it in .env or MCP client config env block');
  return t;
}

// Serialize params: objects → JSON, arrays → comma-joined, null/undefined → skipped.
function encodeParams(params) {
  const out = {};
  for (const [k, v] of Object.entries(params ?? {})) {
    if (v == null) continue;
    if (Array.isArray(v)) out[k] = v.join(',');
    else if (typeof v === 'object') out[k] = JSON.stringify(v);
    else out[k] = String(v);
  }
  return out;
}

export async function graph(path, { params = {}, asPage = null, token = null } = {}) {
  const url = new URL(`${BASE()}/${path}`);
  const accessToken = token ?? (asPage ? await getPageToken(asPage) : systemToken());
  for (const [k, v] of Object.entries(encodeParams(params))) url.searchParams.set(k, v);
  url.searchParams.set('access_token', accessToken);

  const started = Date.now();
  const res = await fetch(url);
  const body = await res.json().catch(() => ({}));
  const ms = Date.now() - started;
  process.stderr.write(`[graph] ${res.status} ${ms}ms ${path}\n`);

  if (body.error) throw new GraphError(body.error, path);
  if (!res.ok) throw new Error(`HTTP ${res.status} on ${path}: ${JSON.stringify(body).slice(0, 300)}`);
  return body;
}

// POST to Graph — params go in body as form-urlencoded (matching Meta's recommended style).
// Objects/arrays JSON-encoded the same way as GET params.
export async function graphPost(path, { params = {}, asPage = null, token = null } = {}) {
  const accessToken = token ?? (asPage ? await getPageToken(asPage) : systemToken());
  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(encodeParams(params))) body.set(k, v);
  body.set('access_token', accessToken);

  const started = Date.now();
  const res = await fetch(`${BASE()}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const json = await res.json().catch(() => ({}));
  process.stderr.write(`[graph POST] ${res.status} ${Date.now() - started}ms ${path}\n`);
  if (json.error) throw new GraphError(json.error, path);
  if (!res.ok) throw new Error(`HTTP ${res.status} on POST ${path}: ${JSON.stringify(json).slice(0, 300)}`);
  return json;
}

export async function graphDelete(path, { asPage = null } = {}) {
  const accessToken = asPage ? await getPageToken(asPage) : systemToken();
  const url = new URL(`${BASE()}/${path}`);
  url.searchParams.set('access_token', accessToken);
  const started = Date.now();
  const res = await fetch(url, { method: 'DELETE' });
  const json = await res.json().catch(() => ({}));
  process.stderr.write(`[graph DELETE] ${res.status} ${Date.now() - started}ms ${path}\n`);
  if (json.error) throw new GraphError(json.error, path);
  if (!res.ok) throw new Error(`HTTP ${res.status} on DELETE ${path}: ${JSON.stringify(json).slice(0, 300)}`);
  return json;
}

// Multipart upload — for /adimages and /advideos. fileField is the expected field name
// ("source" for images; "source" or "file_url" for videos). fileBuf is a Buffer or Uint8Array.
export async function graphUpload(path, { fileField, fileName, fileBuf, extraFields = {}, contentType = 'application/octet-stream' }) {
  const accessToken = systemToken();
  const form = new FormData();
  form.set('access_token', accessToken);
  for (const [k, v] of Object.entries(encodeParams(extraFields))) form.set(k, v);
  if (fileBuf) {
    const blob = new Blob([fileBuf], { type: contentType });
    form.set(fileField, blob, fileName || 'upload.bin');
  }
  const started = Date.now();
  const res = await fetch(`${BASE()}/${path}`, { method: 'POST', body: form });
  const json = await res.json().catch(() => ({}));
  process.stderr.write(`[graph UPLOAD] ${res.status} ${Date.now() - started}ms ${path}\n`);
  if (json.error) throw new GraphError(json.error, path);
  if (!res.ok) throw new Error(`HTTP ${res.status} on UPLOAD ${path}: ${JSON.stringify(json).slice(0, 300)}`);
  return json;
}

// Auto-paginate up to `maxPages` pages. Default 1 page.
export async function graphPaged(path, { params = {}, asPage = null, maxPages = 1 } = {}) {
  let out = [];
  let p = { ...params };
  let pageCount = 0;
  let after = null;
  do {
    if (after) p.after = after;
    const body = await graph(path, { params: p, asPage });
    if (Array.isArray(body.data)) out = out.concat(body.data);
    after = body.paging?.cursors?.after && body.paging?.next ? body.paging.cursors.after : null;
    pageCount++;
  } while (after && pageCount < maxPages);
  return out;
}

// Page Token cache — derived from system token via GET /{page_id}?fields=access_token.
const pageTokenCache = new Map();

export async function getPageToken(pageId) {
  if (!pageId) throw new Error('pageId is required to derive page token');
  if (pageTokenCache.has(pageId)) return pageTokenCache.get(pageId);
  const body = await graph(pageId, { params: { fields: 'access_token' } });
  if (!body.access_token) throw new Error(`No access_token returned for page ${pageId} — system user may lack Page permission`);
  pageTokenCache.set(pageId, body.access_token);
  return body.access_token;
}

// Resolve a default ad_account_id: arg > env.DEFAULT_AD_ACCOUNT_ID > only one in me/adaccounts.
let cachedAccountDefault = null;
export async function resolveAdAccountId(provided) {
  if (provided) return provided.startsWith('act_') ? provided : `act_${provided}`;
  const env = process.env.DEFAULT_AD_ACCOUNT_ID;
  if (env) return env.startsWith('act_') ? env : `act_${env}`;
  if (cachedAccountDefault) return cachedAccountDefault;
  const body = await graph('me/adaccounts', { params: { fields: 'account_id,name', limit: 50 } });
  const data = body.data ?? [];
  if (data.length === 0) throw new Error('No ad accounts accessible with this token');
  if (data.length > 1) {
    const list = data.map(a => `  - act_${a.account_id} (${a.name})`).join('\n');
    throw new Error(`Multiple ad accounts accessible — pass ad_account_id or set DEFAULT_AD_ACCOUNT_ID:\n${list}`);
  }
  cachedAccountDefault = `act_${data[0].account_id}`;
  return cachedAccountDefault;
}

let cachedPageDefault = null;
export async function resolvePageId(provided) {
  if (provided) return String(provided);
  const env = process.env.DEFAULT_PAGE_ID;
  if (env) return env;
  if (cachedPageDefault) return cachedPageDefault;
  const body = await graph('me/accounts', { params: { fields: 'id,name', limit: 50 } });
  const data = body.data ?? [];
  if (data.length === 0) throw new Error('No pages accessible with this token');
  if (data.length > 1) {
    const list = data.map(p => `  - ${p.id} (${p.name})`).join('\n');
    throw new Error(`Multiple pages accessible — pass page_id or set DEFAULT_PAGE_ID:\n${list}`);
  }
  cachedPageDefault = data[0].id;
  return cachedPageDefault;
}

export function resolveBusinessId(provided) {
  return provided || process.env.DEFAULT_BUSINESS_ID || null;
}
