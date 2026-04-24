import { graph, graphPaged, resolvePageId } from '../graph.js';

const LEAD_FIELDS = 'id,created_time,field_data,campaign_id,campaign_name,adset_id,adset_name,ad_id,ad_name,form_id,is_organic,platform';

export async function meta_list_leadgen_forms({ page_id, limit = 50 } = {}) {
  const pid = await resolvePageId(page_id);
  const body = await graph(`${pid}/leadgen_forms`, {
    asPage: pid,
    params: { fields: 'id,name,status,leads_count,created_time,locale,questions', limit },
  });
  return { page_id: pid, data: body.data ?? [], paging: body.paging };
}

export async function meta_get_form({ form_id }) {
  if (!form_id) throw new Error('form_id is required');
  // Lead Ads forms are Page-scoped; derive page_id from the form first (works with page token derived from system token).
  const meta = await graph(form_id, { params: { fields: 'page{id}' } });
  const pid = meta?.page?.id;
  if (!pid) throw new Error(`Cannot resolve page for form ${form_id} — token may lack access`);
  return graph(form_id, {
    asPage: pid,
    params: { fields: 'id,name,status,leads_count,created_time,locale,questions,privacy_policy_url,context_card,thank_you_page,tracking_parameters' },
  });
}

export async function meta_get_leads({ form_id, since, limit = 50, max_pages = 1 } = {}) {
  if (!form_id) throw new Error('form_id is required');
  const meta = await graph(form_id, { params: { fields: 'page{id}' } });
  const pid = meta?.page?.id;
  if (!pid) throw new Error(`Cannot resolve page for form ${form_id}`);
  const params = { fields: LEAD_FIELDS, limit };
  if (since) {
    // accept YYYY-MM-DD or unix
    const ts = /^\d+$/.test(String(since)) ? Number(since) : Math.floor(new Date(since).getTime() / 1000);
    if (Number.isFinite(ts)) params.filtering = [{ field: 'time_created', operator: 'GREATER_THAN', value: ts }];
  }
  const data = await graphPaged(`${form_id}/leads`, { asPage: pid, params, maxPages: max_pages });
  return { form_id, page_id: pid, count: data.length, data };
}

export async function meta_get_ad_leads({ ad_id, limit = 50 } = {}) {
  if (!ad_id) throw new Error('ad_id is required');
  const body = await graph(`${ad_id}/leads`, { params: { fields: LEAD_FIELDS, limit } });
  return { ad_id, data: body.data ?? [], paging: body.paging };
}
