// Input schemas for all MCP tools. Descriptions are written for LLMs —
// concrete, include enum values and when-to-use hints.

const DATE_PRESETS = [
  'today', 'yesterday',
  'this_month', 'last_month',
  'this_quarter', 'last_quarter',
  'this_year', 'last_year',
  'last_3d', 'last_7d', 'last_14d', 'last_28d', 'last_30d', 'last_90d',
  'last_week_mon_sun', 'last_week_sun_sat',
  'maximum',
];

export const TOOLS = [
  {
    name: 'meta_whoami',
    description: '返回当前 token 的主体(id/name)+ 持有的权限列表。用于首次连接时验证 token 有效。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'meta_list_ad_accounts',
    description: '列出当前 token 可访问的全部广告账号(act_xxx),含 name / currency / account_status。多账号场景先调这个拿 id。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'meta_list_pages',
    description: '列出当前 token 可管理的 Facebook Page,含 id / name / tasks。多 page 场景先调这个拿 id。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'meta_list_campaigns',
    description: '列广告活动(Campaign)。默认返回 id/name/status/objective/daily_budget/created_time。',
    inputSchema: {
      type: 'object',
      properties: {
        ad_account_id: { type: 'string', description: '广告账号 id,格式 act_xxx。不填则用 DEFAULT_AD_ACCOUNT_ID 或自动推导(单账号场景)。' },
        effective_status: {
          type: 'array',
          items: { enum: ['ACTIVE', 'PAUSED', 'DELETED', 'ARCHIVED', 'IN_PROCESS', 'WITH_ISSUES'] },
          description: '按有效状态过滤,如 ["ACTIVE"]。',
        },
        fields: { type: 'array', items: { type: 'string' }, description: '自定义字段列表,不填用默认集。' },
        limit: { type: 'integer', default: 25, minimum: 1, maximum: 500 },
      },
    },
  },
  {
    name: 'meta_list_adsets',
    description: '列广告组(AdSet)。可按 campaign 筛,默认返回 id/name/status/campaign_id/daily_budget/optimization_goal/start_time/end_time。',
    inputSchema: {
      type: 'object',
      properties: {
        ad_account_id: { type: 'string', description: 'act_xxx。不填则自动解析。与 campaign_id 二选一。' },
        campaign_id: { type: 'string', description: '若提供,只列该 campaign 下的 adsets。' },
        effective_status: {
          type: 'array',
          items: { enum: ['ACTIVE', 'PAUSED', 'DELETED', 'ARCHIVED', 'IN_PROCESS', 'WITH_ISSUES'] },
        },
        fields: { type: 'array', items: { type: 'string' } },
        limit: { type: 'integer', default: 25 },
      },
    },
  },
  {
    name: 'meta_list_ads',
    description: '列广告(Ad)。可按 adset_id 或 campaign_id 或 ad_account_id 筛。默认 id/name/status/adset_id/campaign_id/creative。',
    inputSchema: {
      type: 'object',
      properties: {
        ad_account_id: { type: 'string' },
        campaign_id: { type: 'string' },
        adset_id: { type: 'string' },
        fields: { type: 'array', items: { type: 'string' } },
        limit: { type: 'integer', default: 25 },
      },
    },
  },
  {
    name: 'meta_get_insights',
    description:
      '★核心:拉广告效果数据(spend/impressions/clicks/ctr/cpc/cpm/reach/frequency/actions/action_values/cost_per_action_type)。' +
      '支持 account/campaign/adset/ad 四个层级。' +
      '时间:date_preset 或 time_range 二选一。想按天拆分加 time_increment=1。' +
      '可选拆分维度 breakdowns(age,gender,country,publisher_platform,platform_position,impression_device)。',
    inputSchema: {
      type: 'object',
      required: ['level'],
      properties: {
        level: { enum: ['account', 'campaign', 'adset', 'ad'], description: '汇总层级。account=整个账号合计,campaign=每 campaign 一行,以此类推。' },
        object_id: { type: 'string', description: '按 level 决定:account 层填 act_xxx(不填则默认账号);campaign/adset/ad 层填对应 id。' },
        date_preset: { enum: DATE_PRESETS, description: '与 time_range 二选一。常用 yesterday/last_7d/last_30d。' },
        time_range: {
          type: 'object',
          properties: { since: { type: 'string', description: 'YYYY-MM-DD' }, until: { type: 'string', description: 'YYYY-MM-DD' } },
          description: '与 date_preset 二选一。精确时间范围。',
        },
        time_increment: { description: '时间拆分粒度:1 按天、7 按周、"monthly" 按月、"all_days" 合计(默认)。', oneOf: [{ type: 'integer' }, { type: 'string' }] },
        breakdowns: { type: 'array', items: { type: 'string' }, description: '拆分维度,例如 ["country"] 或 ["age","gender"]。' },
        fields: { type: 'array', items: { type: 'string' }, description: '自定义字段列表,不填用默认集(spend/impressions/clicks/ctr/cpc/cpm/reach/frequency/actions/action_values)。' },
        action_attribution_windows: {
          type: 'array',
          items: { enum: ['1d_view', '7d_view', '28d_view', '1d_click', '7d_click', '28d_click'] },
          description: '归因窗口,默认账号设置。',
        },
        limit: { type: 'integer', default: 100 },
      },
    },
  },
  {
    name: 'meta_list_leadgen_forms',
    description: '列 Page 下的所有 Lead Ads 表单。返回 id/name/status(ACTIVE/ARCHIVED)/leads_count/created_time/locale/questions。',
    inputSchema: {
      type: 'object',
      properties: {
        page_id: { type: 'string', description: '不填则用 DEFAULT_PAGE_ID 或自动推导(单 page 场景)。' },
        limit: { type: 'integer', default: 50 },
      },
    },
  },
  {
    name: 'meta_get_form',
    description: '拿单个表单的完整定义,包含 questions(含自定义问题 key)/privacy_policy_url/context_card/thank_you_page。',
    inputSchema: {
      type: 'object',
      required: ['form_id'],
      properties: {
        form_id: { type: 'string' },
      },
    },
  },
  {
    name: 'meta_get_leads',
    description:
      '★核心:拉某表单下的 leads。每条含 field_data(name + values 数组)/created_time/campaign_id/campaign_name/adset_id/adset_name/ad_id/ad_name/form_id/is_organic/platform。' +
      '**注意**:field_data 是 [{name, values}] 结构,需要拍平使用。PII 数据,注意存储与合规。',
    inputSchema: {
      type: 'object',
      required: ['form_id'],
      properties: {
        form_id: { type: 'string' },
        since: { type: 'string', description: 'Unix 时间戳或 YYYY-MM-DD,增量拉取起点。' },
        limit: { type: 'integer', default: 50 },
        max_pages: { type: 'integer', default: 1, description: '自动翻页页数上限。单页最多 limit 条。' },
      },
    },
  },
  {
    name: 'meta_get_ad_leads',
    description: '拉某条 Ad 下的 leads(按 ad_id 而不是 form_id)。适合查"这个广告带来的线索"。',
    inputSchema: {
      type: 'object',
      required: ['ad_id'],
      properties: {
        ad_id: { type: 'string' },
        limit: { type: 'integer', default: 50 },
      },
    },
  },
  {
    name: 'meta_list_custom_audiences',
    description: '列自定义受众(Custom Audience),返回 id/name/subtype/approximate_count_lower_bound。',
    inputSchema: {
      type: 'object',
      properties: {
        ad_account_id: { type: 'string' },
        limit: { type: 'integer', default: 50 },
      },
    },
  },
  {
    name: 'meta_get_ad_creative',
    description: '拿广告创意素材详情(image_url/video_id/title/body/object_type/thumbnail_url)。',
    inputSchema: {
      type: 'object',
      required: ['creative_id'],
      properties: {
        creative_id: { type: 'string' },
      },
    },
  },
  {
    name: 'meta_list_bm_assets',
    description: 'BM(Business Manager)下的资产清单:owned_ad_accounts + owned_pages + system_users。需要 DEFAULT_BUSINESS_ID 或传入 business_id。',
    inputSchema: {
      type: 'object',
      properties: {
        business_id: { type: 'string' },
      },
    },
  },
  {
    name: 'meta_raw_call',
    description:
      '逃生舱:直接调用 Graph API 任意路径。用于 CATALOG 未覆盖的 endpoint。' +
      '**拒绝 params 里的 access_token**(服务器会自动加)。path 不要带前导 /,不要带 version。',
    inputSchema: {
      type: 'object',
      required: ['path'],
      properties: {
        path: { type: 'string', description: '例如 me 或 act_xxx/activities 或 PAGE_ID/posts' },
        params: { type: 'object', description: 'query 参数键值对。arrays 会自动 comma-join,objects 会自动 JSON 序列化。' },
        use_page_token: { type: 'boolean', default: false, description: '是否派生 Page Token(调 Page edges 时设为 true,path 需以 page_id 开头)。' },
        page_id: { type: 'string', description: '配合 use_page_token=true 使用;不填则从 path 推导第一段数字。' },
      },
    },
  },
];
