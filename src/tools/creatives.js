import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { graph, graphPost, graphUpload, resolveAdAccountId, resolvePageId } from '../graph.js';

export async function meta_create_ad_creative(args = {}) {
  if (!args.name) throw new Error('name is required');
  if (!args.object_story_spec && !args.object_story_id) {
    throw new Error('object_story_spec (inline) or object_story_id (existing post) is required');
  }
  const acc = await resolveAdAccountId(args.ad_account_id);
  const payload = { ...args };
  delete payload.ad_account_id;
  return graphPost(`${acc}/adcreatives`, { params: payload });
}

// Upload image. Accepts either file_path (local) or url (Meta pulls remotely).
export async function meta_upload_ad_image({ ad_account_id, file_path, url, name } = {}) {
  if (!file_path && !url) throw new Error('file_path or url is required');
  const acc = await resolveAdAccountId(ad_account_id);
  if (url) {
    return graphPost(`${acc}/adimages`, { params: { url } });
  }
  const buf = await readFile(file_path);
  const fileName = name || basename(file_path);
  const ext = fileName.split('.').pop()?.toLowerCase();
  const contentType =
    ext === 'png' ? 'image/png' :
    ext === 'gif' ? 'image/gif' :
    ext === 'webp' ? 'image/webp' : 'image/jpeg';
  return graphUpload(`${acc}/adimages`, { fileField: 'source', fileName, fileBuf: buf, contentType });
}

// Upload video. Small videos (< 50MB) ride the simple path; users with larger videos should use resumable upload (not wrapped here — escape via meta_raw_call).
export async function meta_upload_ad_video({ ad_account_id, file_path, file_url, name, title, description } = {}) {
  if (!file_path && !file_url) throw new Error('file_path or file_url is required');
  const acc = await resolveAdAccountId(ad_account_id);
  const extras = {};
  if (name) extras.name = name;
  if (title) extras.title = title;
  if (description) extras.description = description;
  if (file_url) {
    return graphPost(`${acc}/advideos`, { params: { file_url, ...extras } });
  }
  const buf = await readFile(file_path);
  const fileName = name || basename(file_path);
  return graphUpload(`${acc}/advideos`, { fileField: 'source', fileName, fileBuf: buf, extraFields: extras, contentType: 'video/mp4' });
}

// Preview an ad (existing or hypothetical). Either ad_id OR (creative + ad_format) works.
export async function meta_generate_ad_preview({ ad_id, creative, ad_format = 'DESKTOP_FEED_STANDARD', ad_account_id, post_id } = {}) {
  if (ad_id) {
    return graph(`${ad_id}/previews`, { params: { ad_format } });
  }
  if (post_id) {
    return graph(`${post_id}/previews`, { params: { ad_format } });
  }
  if (!creative) throw new Error('ad_id, post_id, or creative (JSON) is required');
  const acc = await resolveAdAccountId(ad_account_id);
  return graph(`${acc}/generatepreviews`, { params: { creative, ad_format } });
}
