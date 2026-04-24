import { graph } from '../graph.js';

export async function meta_whoami() {
  const [me, perms] = await Promise.all([
    graph('me', { params: { fields: 'id,name' } }),
    graph('me/permissions', {}),
  ]);
  return {
    id: me.id,
    name: me.name,
    permissions: (perms.data ?? []).filter(p => p.status === 'granted').map(p => p.permission),
  };
}

export async function meta_list_ad_accounts() {
  const body = await graph('me/adaccounts', {
    params: { fields: 'id,account_id,name,currency,account_status,amount_spent,balance,timezone_name', limit: 100 },
  });
  return body.data ?? [];
}

export async function meta_list_pages() {
  const body = await graph('me/accounts', {
    params: { fields: 'id,name,category,tasks,fan_count', limit: 100 },
  });
  return (body.data ?? []).map(p => ({ id: p.id, name: p.name, category: p.category, tasks: p.tasks, fan_count: p.fan_count }));
}
