import { graph, graphPost, resolveAdAccountId } from '../graph.js';

// Search interests / behaviors / work positions / education / family statuses / etc.
export async function meta_search_targeting({ q, type = 'adinterest', limit = 25, locale } = {}) {
  if (!q) throw new Error('q (search query) is required');
  const params = { type, q, limit };
  if (locale) params.locale = locale;
  return graph('search', { params });
}

// Geo search — country / region / city / zip / geo_market / electoral_district / country_group.
export async function meta_search_geo({ q, location_types = ['country', 'city', 'region'], country_code, limit = 25 } = {}) {
  if (!q) throw new Error('q (place name) is required');
  const params = { type: 'adgeolocation', q, location_types, limit };
  if (country_code) params.country_code = country_code;
  return graph('search', { params });
}

// Browse targeting categories (hierarchical — demographics / interests / behaviors).
export async function meta_targeting_browse({ ad_account_id, class: cls, limit = 100 } = {}) {
  const acc = await resolveAdAccountId(ad_account_id);
  const params = { limit };
  if (cls) params.class = cls;
  return graph(`${acc}/targetingbrowse`, { params });
}

// Validate a targeting spec — catches typos in interest ids before creating the adset.
export async function meta_targeting_validate({ ad_account_id, targeting_list } = {}) {
  if (!targeting_list) throw new Error('targeting_list is required — array of {type, id/name}');
  const acc = await resolveAdAccountId(ad_account_id);
  return graph(`${acc}/targetingvalidation`, { params: { targeting_list } });
}

// Reach estimate — gives approximate audience size for a targeting spec.
export async function meta_get_reach_estimate({ ad_account_id, targeting_spec, optimize_for } = {}) {
  if (!targeting_spec) throw new Error('targeting_spec is required (object)');
  const acc = await resolveAdAccountId(ad_account_id);
  const params = { targeting_spec };
  if (optimize_for) params.optimize_for = optimize_for;
  return graph(`${acc}/reachestimate`, { params });
}

// Delivery estimate — richer signal (daily/weekly outcomes estimate given budget + bid).
export async function meta_get_delivery_estimate({ ad_account_id, targeting_spec, optimization_goal, currency, daily_budget, bid_amount, promoted_object } = {}) {
  if (!targeting_spec) throw new Error('targeting_spec is required');
  if (!optimization_goal) throw new Error('optimization_goal is required (e.g. LEAD_GENERATION, LINK_CLICKS)');
  const acc = await resolveAdAccountId(ad_account_id);
  const params = { targeting_spec, optimization_goal };
  if (currency) params.currency = currency;
  if (daily_budget != null) params.daily_budget = daily_budget;
  if (bid_amount != null) params.bid_amount = bid_amount;
  if (promoted_object) params.promoted_object = promoted_object;
  return graphPost(`${acc}/delivery_estimate`, { params });
}
