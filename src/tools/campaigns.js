import { graph, resolveAdAccountId } from '../graph.js';

const DEFAULT_CAMPAIGN_FIELDS = 'id,name,status,effective_status,objective,buying_type,daily_budget,lifetime_budget,created_time,start_time,stop_time';
const DEFAULT_ADSET_FIELDS = 'id,name,status,effective_status,campaign_id,daily_budget,lifetime_budget,optimization_goal,billing_event,start_time,end_time';
const DEFAULT_AD_FIELDS = 'id,name,status,effective_status,adset_id,campaign_id,creative,created_time';

export async function meta_list_campaigns({ ad_account_id, effective_status, fields, limit = 25 } = {}) {
  const acc = await resolveAdAccountId(ad_account_id);
  const params = { fields: fields?.join(',') || DEFAULT_CAMPAIGN_FIELDS, limit };
  if (effective_status?.length) params.effective_status = effective_status;
  const body = await graph(`${acc}/campaigns`, { params });
  return { ad_account_id: acc, data: body.data ?? [], paging: body.paging };
}

export async function meta_list_adsets({ ad_account_id, campaign_id, effective_status, fields, limit = 25 } = {}) {
  const params = { fields: fields?.join(',') || DEFAULT_ADSET_FIELDS, limit };
  if (effective_status?.length) params.effective_status = effective_status;
  const path = campaign_id ? `${campaign_id}/adsets` : `${await resolveAdAccountId(ad_account_id)}/adsets`;
  const body = await graph(path, { params });
  return { path, data: body.data ?? [], paging: body.paging };
}

export async function meta_list_ads({ ad_account_id, campaign_id, adset_id, fields, limit = 25 } = {}) {
  const params = { fields: fields?.join(',') || DEFAULT_AD_FIELDS, limit };
  let path;
  if (adset_id) path = `${adset_id}/ads`;
  else if (campaign_id) path = `${campaign_id}/ads`;
  else path = `${await resolveAdAccountId(ad_account_id)}/ads`;
  const body = await graph(path, { params });
  return { path, data: body.data ?? [], paging: body.paging };
}

export async function meta_get_ad_creative({ creative_id }) {
  if (!creative_id) throw new Error('creative_id is required');
  return graph(creative_id, {
    params: { fields: 'id,name,status,object_type,image_url,image_hash,video_id,title,body,thumbnail_url,object_story_spec' },
  });
}

export async function meta_list_custom_audiences({ ad_account_id, limit = 50 } = {}) {
  const acc = await resolveAdAccountId(ad_account_id);
  const body = await graph(`${acc}/customaudiences`, {
    params: { fields: 'id,name,subtype,approximate_count_lower_bound,approximate_count_upper_bound,description,time_created', limit },
  });
  return { ad_account_id: acc, data: body.data ?? [], paging: body.paging };
}
