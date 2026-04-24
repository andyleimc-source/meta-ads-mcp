import { graph, resolveAdAccountId } from '../graph.js';

const DEFAULT_FIELDS = [
  'spend', 'impressions', 'clicks', 'ctr', 'cpc', 'cpm',
  'reach', 'frequency', 'actions', 'action_values',
  'inline_link_clicks', 'inline_link_click_ctr',
];

export async function meta_get_insights({
  level,
  object_id,
  date_preset,
  time_range,
  time_increment,
  breakdowns,
  fields,
  action_attribution_windows,
  limit = 100,
} = {}) {
  if (!level) throw new Error('level is required (account|campaign|adset|ad)');

  // account 层默认用 DEFAULT_AD_ACCOUNT_ID;其他层级需要显式 object_id
  let id = object_id;
  if (!id && level === 'account') id = await resolveAdAccountId(null);
  if (!id) throw new Error(`object_id is required when level=${level}`);
  if (level === 'account' && !id.startsWith('act_')) id = `act_${id}`;

  const params = {
    level,
    fields: (fields ?? DEFAULT_FIELDS).join(','),
    limit,
  };
  if (date_preset) params.date_preset = date_preset;
  if (time_range) params.time_range = time_range;
  if (time_increment != null) params.time_increment = time_increment;
  if (breakdowns?.length) params.breakdowns = breakdowns.join(',');
  if (action_attribution_windows?.length) params.action_attribution_windows = action_attribution_windows;

  if (!date_preset && !time_range) params.date_preset = 'last_7d';

  const body = await graph(`${id}/insights`, { params });
  return {
    object_id: id,
    level,
    date_preset: params.date_preset,
    time_range: params.time_range,
    row_count: (body.data ?? []).length,
    data: body.data ?? [],
    paging: body.paging,
  };
}
