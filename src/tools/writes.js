import { graph, graphPost, graphDelete, resolveAdAccountId } from '../graph.js';

// Helper: strip control keys so callers can spread arbitrary payloads through.
function omit(obj, keys) {
  const out = { ...obj };
  for (const k of keys) delete out[k];
  return out;
}

// ───── Campaign ─────

export async function meta_create_campaign(args = {}) {
  if (!args.name) throw new Error('name is required');
  if (!args.objective) throw new Error('objective is required (e.g. OUTCOME_LEADS, OUTCOME_TRAFFIC, OUTCOME_ENGAGEMENT)');
  const acc = await resolveAdAccountId(args.ad_account_id);
  const payload = {
    status: args.status || 'PAUSED',
    special_ad_categories: args.special_ad_categories ?? [],
    ...omit(args, ['ad_account_id']),
  };
  return graphPost(`${acc}/campaigns`, { params: payload });
}

export async function meta_update_campaign({ campaign_id, ...updates } = {}) {
  if (!campaign_id) throw new Error('campaign_id is required');
  return graphPost(campaign_id, { params: updates });
}

export async function meta_delete_campaign({ campaign_id } = {}) {
  if (!campaign_id) throw new Error('campaign_id is required');
  return graphDelete(campaign_id);
}

export async function meta_copy_campaign({ campaign_id, deep_copy = true, status_option = 'PAUSED', ...extra } = {}) {
  if (!campaign_id) throw new Error('campaign_id is required');
  return graphPost(`${campaign_id}/copies`, { params: { deep_copy, status_option, ...extra } });
}

// ───── AdSet ─────

export async function meta_create_adset(args = {}) {
  for (const k of ['name', 'campaign_id', 'optimization_goal', 'billing_event']) {
    if (!args[k]) throw new Error(`${k} is required`);
  }
  if (!args.daily_budget && !args.lifetime_budget) {
    throw new Error('daily_budget or lifetime_budget is required (in minor currency unit — e.g. USD cents)');
  }
  if (!args.targeting) throw new Error('targeting is required (object with geo_locations / age_min / age_max / etc.)');
  const acc = await resolveAdAccountId(args.ad_account_id);
  const payload = {
    status: args.status || 'PAUSED',
    ...omit(args, ['ad_account_id']),
  };
  return graphPost(`${acc}/adsets`, { params: payload });
}

export async function meta_update_adset({ adset_id, ...updates } = {}) {
  if (!adset_id) throw new Error('adset_id is required');
  return graphPost(adset_id, { params: updates });
}

export async function meta_delete_adset({ adset_id } = {}) {
  if (!adset_id) throw new Error('adset_id is required');
  return graphDelete(adset_id);
}

export async function meta_copy_adset({ adset_id, deep_copy = false, status_option = 'PAUSED', ...extra } = {}) {
  if (!adset_id) throw new Error('adset_id is required');
  return graphPost(`${adset_id}/copies`, { params: { deep_copy, status_option, ...extra } });
}

// ───── Ad ─────

export async function meta_create_ad(args = {}) {
  for (const k of ['name', 'adset_id', 'creative']) {
    if (!args[k]) throw new Error(`${k} is required (creative = { creative_id })`);
  }
  const acc = await resolveAdAccountId(args.ad_account_id);
  const payload = {
    status: args.status || 'PAUSED',
    ...omit(args, ['ad_account_id']),
  };
  return graphPost(`${acc}/ads`, { params: payload });
}

export async function meta_update_ad({ ad_id, ...updates } = {}) {
  if (!ad_id) throw new Error('ad_id is required');
  return graphPost(ad_id, { params: updates });
}

export async function meta_delete_ad({ ad_id } = {}) {
  if (!ad_id) throw new Error('ad_id is required');
  return graphDelete(ad_id);
}

export async function meta_copy_ad({ ad_id, status_option = 'PAUSED', ...extra } = {}) {
  if (!ad_id) throw new Error('ad_id is required');
  return graphPost(`${ad_id}/copies`, { params: { status_option, ...extra } });
}
