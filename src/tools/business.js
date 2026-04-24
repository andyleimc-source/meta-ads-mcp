import { graph, resolveBusinessId } from '../graph.js';

export async function meta_list_bm_assets({ business_id } = {}) {
  const bid = resolveBusinessId(business_id);
  if (!bid) throw new Error('business_id is required — pass it or set DEFAULT_BUSINESS_ID in env');

  const [self, accounts, pages, sysUsers] = await Promise.all([
    graph(bid, { params: { fields: 'id,name,primary_page,created_time,timezone_id,verification_status' } }),
    graph(`${bid}/owned_ad_accounts`, { params: { fields: 'id,name,account_id,currency,account_status', limit: 100 } }),
    graph(`${bid}/owned_pages`, { params: { fields: 'id,name,category', limit: 100 } }),
    graph(`${bid}/system_users`, { params: { fields: 'id,name' } }),
  ]);
  return {
    business: self,
    owned_ad_accounts: accounts.data ?? [],
    owned_pages: pages.data ?? [],
    system_users: sysUsers.data ?? [],
  };
}
