import { graph, graphPost, graphDelete, graphPaged, resolveAdAccountId } from '../graph.js';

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

// ───── Clone campaign to another country (Lead Ads-safe) ─────
// Graph API /copies refuses deep_copy on Lead Ads (lead_gen_form 权限限制),
// 这里走 create_campaign → create_adset(覆盖 targeting.geo_locations.countries)→
// create_ad(复用源 creative_id) 的手工重建路径,产物全部 PAUSED。
export async function meta_clone_campaign_to_country({
  campaign_id,
  target_country,
  name_suffix,
  ad_account_id,
} = {}) {
  if (!campaign_id) throw new Error('campaign_id is required');
  if (!target_country) throw new Error('target_country is required (ISO-3166 alpha-2, e.g. "TR")');
  const country = String(target_country).toUpperCase();
  const suffix = name_suffix ?? ` - ${country}`;
  const acc = await resolveAdAccountId(ad_account_id);

  const src = await graph(campaign_id, {
    params: { fields: 'name,objective,buying_type,special_ad_categories,bid_strategy,daily_budget,lifetime_budget' },
  });

  const newCampaign = await graphPost(`${acc}/campaigns`, {
    params: {
      name: `${src.name}${suffix}`,
      objective: src.objective,
      buying_type: src.buying_type || 'AUCTION',
      special_ad_categories: src.special_ad_categories ?? [],
      ...(src.bid_strategy ? { bid_strategy: src.bid_strategy } : {}),
      ...(src.daily_budget ? { daily_budget: src.daily_budget } : {}),
      ...(src.lifetime_budget ? { lifetime_budget: src.lifetime_budget } : {}),
      status: 'PAUSED',
    },
  });

  const adsetFields = 'name,optimization_goal,billing_event,bid_amount,bid_strategy,daily_budget,lifetime_budget,targeting,promoted_object,destination_type,attribution_spec,start_time,end_time';
  const adsetsRes = await graphPaged(`${campaign_id}/adsets`, { params: { fields: adsetFields }, maxPages: 20 });
  const srcAdsets = adsetsRes.data || [];

  const adsetMap = [];
  const adMap = [];
  for (const s of srcAdsets) {
    const targeting = { ...(s.targeting || {}) };
    targeting.geo_locations = {
      ...(targeting.geo_locations || {}),
      countries: [country],
      // 覆盖国家级定向时清掉源里可能带的 cities/regions/zips,避免与新国家冲突
      cities: undefined, regions: undefined, zips: undefined, geo_markets: undefined,
    };
    for (const k of Object.keys(targeting.geo_locations)) {
      if (targeting.geo_locations[k] === undefined) delete targeting.geo_locations[k];
    }

    const newAdset = await graphPost(`${acc}/adsets`, {
      params: {
        name: `${s.name}${suffix}`,
        campaign_id: newCampaign.id,
        optimization_goal: s.optimization_goal,
        billing_event: s.billing_event,
        ...(s.bid_amount ? { bid_amount: s.bid_amount } : {}),
        ...(s.bid_strategy ? { bid_strategy: s.bid_strategy } : {}),
        ...(s.daily_budget ? { daily_budget: s.daily_budget } : {}),
        ...(s.lifetime_budget ? { lifetime_budget: s.lifetime_budget } : {}),
        targeting,
        ...(s.promoted_object ? { promoted_object: s.promoted_object } : {}),
        ...(s.destination_type ? { destination_type: s.destination_type } : {}),
        ...(s.attribution_spec ? { attribution_spec: s.attribution_spec } : {}),
        status: 'PAUSED',
      },
    });
    adsetMap.push({ source_id: s.id, copied_id: newAdset.id });

    const adsRes = await graphPaged(`${s.id}/ads`, { params: { fields: 'name,creative' }, maxPages: 20 });
    for (const a of adsRes.data || []) {
      const creativeId = a.creative?.id;
      if (!creativeId) continue;
      const newAd = await graphPost(`${acc}/ads`, {
        params: {
          name: `${a.name}${suffix}`,
          adset_id: newAdset.id,
          creative: { creative_id: creativeId },
          status: 'PAUSED',
        },
      });
      adMap.push({ source_id: a.id, copied_id: newAd.id });
    }
  }

  return {
    copied_campaign_id: newCampaign.id,
    target_country: country,
    adsets: adsetMap,
    ads: adMap,
    note: 'All objects created in PAUSED state. Lead forms reused via creative_id (same form, same page).',
  };
}
