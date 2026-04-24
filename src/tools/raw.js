import { graph } from '../graph.js';

export async function meta_raw_call({ path, params = {}, use_page_token = false, page_id } = {}) {
  if (!path) throw new Error('path is required');
  if (path.startsWith('/')) path = path.slice(1);
  if (/^v\d+\.\d+\//.test(path)) throw new Error('path should not include API version prefix — the server adds it');
  if (params && Object.prototype.hasOwnProperty.call(params, 'access_token')) {
    throw new Error('params.access_token is not allowed — token is injected by the server');
  }
  let asPage = null;
  if (use_page_token) {
    asPage = page_id || (path.match(/^(\d+)(\/|$)/)?.[1] ?? null);
    if (!asPage) throw new Error('use_page_token=true requires page_id or a numeric id as first path segment');
  }
  return graph(path, { params, asPage });
}
