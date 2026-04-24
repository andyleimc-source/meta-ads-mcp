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
  // ═════════ WRITES: Campaign / AdSet / Ad CRUD + Copy ═════════
  {
    name: 'meta_create_campaign',
    description:
      '创建 Campaign。**必填**:name、objective(如 OUTCOME_LEADS / OUTCOME_TRAFFIC / OUTCOME_ENGAGEMENT / OUTCOME_SALES / OUTCOME_AWARENESS / OUTCOME_APP_PROMOTION)。' +
      'status 默认 PAUSED(建完不自动投,避免花钱)。special_ad_categories 默认 []——Meta 强制要求该字段,普通商业广告传 []。' +
      '预算可在 campaign 层设 daily_budget / lifetime_budget(单位:最小货币单位,例 USD 1 元 = 100),也可放在 adset 层。',
    inputSchema: {
      type: 'object',
      required: ['name', 'objective'],
      properties: {
        ad_account_id: { type: 'string', description: 'act_xxx。不填自动解析。' },
        name: { type: 'string' },
        objective: { type: 'string', description: 'OUTCOME_LEADS / OUTCOME_TRAFFIC / OUTCOME_ENGAGEMENT / OUTCOME_SALES / OUTCOME_AWARENESS / OUTCOME_APP_PROMOTION' },
        status: { enum: ['ACTIVE', 'PAUSED'], default: 'PAUSED' },
        special_ad_categories: { type: 'array', items: { enum: ['NONE', 'EMPLOYMENT', 'HOUSING', 'CREDIT', 'ISSUES_ELECTIONS_POLITICS', 'ONLINE_GAMBLING_AND_GAMING', 'FINANCIAL_PRODUCTS_SERVICES'] }, description: '强制字段,普通商业广告传 [](默认)。' },
        buying_type: { enum: ['AUCTION', 'RESERVED'], description: '默认 AUCTION。' },
        daily_budget: { type: 'integer', description: '最小货币单位,USD 100 = $1。与 lifetime_budget 二选一。' },
        lifetime_budget: { type: 'integer' },
        bid_strategy: { enum: ['LOWEST_COST_WITHOUT_CAP', 'LOWEST_COST_WITH_BID_CAP', 'COST_CAP', 'LOWEST_COST_WITH_MIN_ROAS'] },
        start_time: { type: 'string', description: 'ISO8601' },
        stop_time: { type: 'string' },
      },
    },
  },
  {
    name: 'meta_update_campaign',
    description: '修改 Campaign(name / status / daily_budget / bid_strategy 等)。除 campaign_id 外的字段都会原样 POST 到 Graph。',
    inputSchema: {
      type: 'object',
      required: ['campaign_id'],
      properties: {
        campaign_id: { type: 'string' },
        name: { type: 'string' },
        status: { enum: ['ACTIVE', 'PAUSED', 'DELETED', 'ARCHIVED'] },
        daily_budget: { type: 'integer' },
        lifetime_budget: { type: 'integer' },
        bid_strategy: { type: 'string' },
        special_ad_categories: { type: 'array', items: { type: 'string' } },
      },
      additionalProperties: true,
    },
  },
  {
    name: 'meta_delete_campaign',
    description: '删除 Campaign(硬删,不可撤销)。如只是想停投放,用 meta_update_campaign 把 status 改成 PAUSED。',
    inputSchema: { type: 'object', required: ['campaign_id'], properties: { campaign_id: { type: 'string' } } },
  },
  {
    name: 'meta_copy_campaign',
    description:
      '★复制 Campaign。deep_copy=true(默认)会连同下面所有 adsets + ads 一起复制——最快的复刻一个已有广告的办法。' +
      'status_option 默认 PAUSED(副本不自动投)。适合"同一个广告复制到另一个国家"的场景。' +
      '⚠️ Lead Ads(OUTCOME_LEADS + lead_gen_form)**不支持 /copies**——deep_copy=true/false 均会被 Graph 拒(Invalid parameter)。' +
      'Lead Ads 克隆请改用 meta_clone_campaign_to_country(批量按国家克隆),或手工 create_campaign + create_adset + create_ad(复用 creative_id)。',
    inputSchema: {
      type: 'object',
      required: ['campaign_id'],
      properties: {
        campaign_id: { type: 'string' },
        deep_copy: { type: 'boolean', default: true },
        status_option: { enum: ['ACTIVE', 'PAUSED', 'INHERITED_FROM_SOURCE'], default: 'PAUSED' },
        rename_options: { type: 'object', description: '{ rename_strategy: "DEEP_RENAME" | "NO_RENAME" | "ONLY_TOP_LEVEL_RENAME", rename_suffix: "..." }' },
        start_time: { type: 'string' },
        end_time: { type: 'string' },
      },
    },
  },
  {
    name: 'meta_create_adset',
    description:
      '创建 AdSet。**必填**:name / campaign_id / optimization_goal(如 LEAD_GENERATION / LINK_CLICKS / REACH / IMPRESSIONS / POST_ENGAGEMENT) / billing_event(通常 IMPRESSIONS) / targeting / daily_budget 或 lifetime_budget。' +
      'Lead Ads 场景 promoted_object={page_id:"..."}。status 默认 PAUSED。' +
      'targeting 最小示例:{ geo_locations:{countries:["SG"]}, age_min:25, age_max:55 }。' +
      '预算单位是最小货币单位(USD 100 = $1)。',
    inputSchema: {
      type: 'object',
      required: ['name', 'campaign_id', 'optimization_goal', 'billing_event', 'targeting'],
      properties: {
        ad_account_id: { type: 'string' },
        name: { type: 'string' },
        campaign_id: { type: 'string' },
        optimization_goal: { type: 'string', description: 'LEAD_GENERATION / QUALITY_LEAD / LINK_CLICKS / REACH / IMPRESSIONS / POST_ENGAGEMENT / CONVERSIONS / LANDING_PAGE_VIEWS / VALUE / THRUPLAY 等' },
        billing_event: { enum: ['IMPRESSIONS', 'LINK_CLICKS', 'THRUPLAY', 'APP_INSTALLS', 'POST_ENGAGEMENT'], description: '大多数场景用 IMPRESSIONS。' },
        bid_strategy: { type: 'string' },
        bid_amount: { type: 'integer', description: '最小货币单位。用 LOWEST_COST_WITH_BID_CAP / COST_CAP 时必填。' },
        daily_budget: { type: 'integer' },
        lifetime_budget: { type: 'integer' },
        targeting: { type: 'object', description: '{ geo_locations, age_min, age_max, genders, locales, interests, behaviors, custom_audiences, excluded_custom_audiences, publisher_platforms, facebook_positions, instagram_positions, device_platforms, flexible_spec 等 }' },
        promoted_object: { type: 'object', description: 'Lead Ads: {page_id}。App install: {application_id, object_store_url}。Conversion: {pixel_id, custom_event_type}。' },
        status: { enum: ['ACTIVE', 'PAUSED'], default: 'PAUSED' },
        start_time: { type: 'string' },
        end_time: { type: 'string' },
        attribution_spec: { type: 'array' },
        destination_type: { type: 'string', description: 'ON_AD / ON_POST / ON_PAGE / WEBSITE / APP / MESSENGER / INSTAGRAM_DIRECT / UNDEFINED 等' },
      },
    },
  },
  {
    name: 'meta_update_adset',
    description: '修改 AdSet(name / status / budget / targeting / schedule 等)。',
    inputSchema: {
      type: 'object',
      required: ['adset_id'],
      properties: {
        adset_id: { type: 'string' },
        name: { type: 'string' },
        status: { enum: ['ACTIVE', 'PAUSED', 'DELETED', 'ARCHIVED'] },
        daily_budget: { type: 'integer' },
        lifetime_budget: { type: 'integer' },
        bid_amount: { type: 'integer' },
        targeting: { type: 'object' },
        end_time: { type: 'string' },
      },
      additionalProperties: true,
    },
  },
  {
    name: 'meta_delete_adset',
    description: '删除 AdSet。停投改状态即可,不必删。',
    inputSchema: { type: 'object', required: ['adset_id'], properties: { adset_id: { type: 'string' } } },
  },
  {
    name: 'meta_copy_adset',
    description:
      '复制 AdSet。deep_copy 默认 false(只复制 adset 本身不复制 ads);想连同 ads 一起复制设 true。' +
      '⚠️ Lead Ads 场景 deep_copy=true 会被 Graph 拒——只能 deep_copy=false 拿到空 adset,再用 meta_create_ad 复用源 creative_id 手工补 ad。',
    inputSchema: {
      type: 'object',
      required: ['adset_id'],
      properties: {
        adset_id: { type: 'string' },
        deep_copy: { type: 'boolean', default: false },
        status_option: { enum: ['ACTIVE', 'PAUSED', 'INHERITED_FROM_SOURCE'], default: 'PAUSED' },
        rename_options: { type: 'object' },
        start_time: { type: 'string' },
        end_time: { type: 'string' },
      },
    },
  },
  {
    name: 'meta_create_ad',
    description:
      '创建 Ad。**必填**:name / adset_id / creative(最简 {creative_id:"..."},需先调 meta_create_ad_creative)。status 默认 PAUSED。',
    inputSchema: {
      type: 'object',
      required: ['name', 'adset_id', 'creative'],
      properties: {
        ad_account_id: { type: 'string' },
        name: { type: 'string' },
        adset_id: { type: 'string' },
        creative: { type: 'object', description: '{creative_id:"..."} 或内联 {name, object_story_spec: ...}' },
        status: { enum: ['ACTIVE', 'PAUSED'], default: 'PAUSED' },
        tracking_specs: { type: 'array' },
        conversion_specs: { type: 'array' },
      },
    },
  },
  {
    name: 'meta_update_ad',
    description: '修改 Ad(name / status / creative 等)。',
    inputSchema: {
      type: 'object',
      required: ['ad_id'],
      properties: {
        ad_id: { type: 'string' },
        name: { type: 'string' },
        status: { enum: ['ACTIVE', 'PAUSED', 'DELETED', 'ARCHIVED'] },
        creative: { type: 'object' },
      },
      additionalProperties: true,
    },
  },
  {
    name: 'meta_delete_ad',
    description: '删除 Ad。',
    inputSchema: { type: 'object', required: ['ad_id'], properties: { ad_id: { type: 'string' } } },
  },
  {
    name: 'meta_copy_ad',
    description:
      '复制 Ad 到同 adset。' +
      '⚠️ Lead Ads 直接被 Graph 拒(ad 级 /copies 对带 lead_gen_form 的 creative 不可用)——改用 meta_create_ad + {creative_id: 源 creative id} 手工建。',
    inputSchema: {
      type: 'object',
      required: ['ad_id'],
      properties: {
        ad_id: { type: 'string' },
        status_option: { enum: ['ACTIVE', 'PAUSED', 'INHERITED_FROM_SOURCE'], default: 'PAUSED' },
        rename_options: { type: 'object' },
      },
    },
  },
  {
    name: 'meta_clone_campaign_to_country',
    description:
      '★按国家克隆 Campaign(Lead Ads 专用,绕开 /copies 的 deep_copy 限制)。' +
      '路径:读源 campaign → create_campaign(同 objective/buying_type/special_ad_categories)→ 逐个 adset 读取 targeting 并覆盖 geo_locations.countries=[target_country] 后 create_adset → 每个 ad 复用源 creative_id 通过 create_ad 重建。' +
      '产物全部 PAUSED。预算/优化目标/计费方式/兴趣/职位/版位等全部继承;targeting 里若有 cities/regions/zips/geo_markets 会被清空(避免与新国家冲突)。' +
      '适合"FACEBOOK-Partner-越南 → FACEBOOK-Partner-土耳其"这种批量按国家开投的场景。',
    inputSchema: {
      type: 'object',
      required: ['campaign_id', 'target_country'],
      properties: {
        campaign_id: { type: 'string', description: '源 campaign id' },
        target_country: { type: 'string', description: 'ISO-3166 alpha-2 国家码,如 TR / JP / SA(大小写均可)' },
        name_suffix: { type: 'string', description: '可选。追加到 campaign/adset/ad 名字后的后缀。默认 " - <TARGET_COUNTRY>"。' },
        ad_account_id: { type: 'string', description: '可选。不填则自动解析。' },
      },
    },
  },

  // ═════════ CREATIVE: ad creative + image/video upload + preview ═════════
  {
    name: 'meta_create_ad_creative',
    description:
      '创建广告创意(Ad Creative)。**必填**:name + (object_story_spec 内联 / object_story_id 已有 Page post)。' +
      'Lead Ads 典型 object_story_spec:{ page_id, link_data: { message, link, name, description, image_hash, call_to_action: { type: "SIGN_UP", value: { lead_gen_form_id } } } }。' +
      '图片必须先用 meta_upload_ad_image 得到 image_hash;视频用 meta_upload_ad_video 得到 video_id。',
    inputSchema: {
      type: 'object',
      required: ['name'],
      properties: {
        ad_account_id: { type: 'string' },
        name: { type: 'string' },
        object_story_spec: { type: 'object', description: '{ page_id, link_data / video_data / photo_data / template_data }' },
        object_story_id: { type: 'string', description: '已有 Page 帖子 id,格式 "{page_id}_{post_id}"' },
        degrees_of_freedom_spec: { type: 'object' },
        url_tags: { type: 'string' },
        call_to_action_type: { type: 'string' },
        asset_feed_spec: { type: 'object', description: '动态素材(Advantage+ Creative)' },
      },
    },
  },
  {
    name: 'meta_upload_ad_image',
    description:
      '上传广告图片。本地文件传 file_path(绝对路径);远程图 Meta 自己拉传 url。' +
      '返回 images 对象,每个 key 含 hash——把 hash 塞进 Ad Creative 的 image_hash 字段。',
    inputSchema: {
      type: 'object',
      properties: {
        ad_account_id: { type: 'string' },
        file_path: { type: 'string', description: '本地绝对路径。与 url 二选一。' },
        url: { type: 'string', description: '远程图片 URL,Meta 服务器会拉。' },
        name: { type: 'string', description: '可选,文件名(multipart 传文件时用)。' },
      },
    },
  },
  {
    name: 'meta_upload_ad_video',
    description:
      '上传广告视频(简单上传,适合 < 50MB)。本地传 file_path,远程传 file_url。大视频走 resumable 上传——用 meta_raw_call 自行分片。返回包含 video_id。',
    inputSchema: {
      type: 'object',
      properties: {
        ad_account_id: { type: 'string' },
        file_path: { type: 'string' },
        file_url: { type: 'string' },
        name: { type: 'string' },
        title: { type: 'string' },
        description: { type: 'string' },
      },
    },
  },
  {
    name: 'meta_generate_ad_preview',
    description:
      '预览广告。三种模式:1)ad_id——预览已建广告;2)post_id(格式 {page_id}_{post_id})——预览已有帖子;3)creative(内联 JSON,如 {object_story_spec:...})——预览未建的创意。' +
      'ad_format 常用:DESKTOP_FEED_STANDARD / MOBILE_FEED_STANDARD / INSTAGRAM_STANDARD / INSTAGRAM_STORY / FACEBOOK_STORY / MOBILE_NATIVE。',
    inputSchema: {
      type: 'object',
      properties: {
        ad_id: { type: 'string' },
        post_id: { type: 'string' },
        creative: { type: 'object' },
        ad_account_id: { type: 'string' },
        ad_format: { type: 'string', default: 'DESKTOP_FEED_STANDARD' },
      },
    },
  },

  // ═════════ TARGETING helpers ═════════
  {
    name: 'meta_search_targeting',
    description:
      '搜索兴趣/行为/职位/学历 ID。type 常用:adinterest / adinterestsuggestion / adTargetingCategory / adworkposition / adworkemployer / adstudyschool / adstudyfield / adfamily_statuses / adrelationship_statuses。',
    inputSchema: {
      type: 'object',
      required: ['q'],
      properties: {
        q: { type: 'string', description: '关键词,例 "小型企业主"' },
        type: { type: 'string', default: 'adinterest' },
        limit: { type: 'integer', default: 25 },
        locale: { type: 'string', description: '如 zh_CN / en_US,影响返回名字语言。' },
      },
    },
  },
  {
    name: 'meta_search_geo',
    description: '搜地理位置(国家/城市/区域/邮编等),返回 key(传给 targeting.geo_locations 用的 id)+ name + country_code。',
    inputSchema: {
      type: 'object',
      required: ['q'],
      properties: {
        q: { type: 'string' },
        location_types: { type: 'array', items: { enum: ['country', 'region', 'city', 'zip', 'geo_market', 'electoral_district', 'country_group', 'subcity', 'neighborhood'] }, default: ['country', 'city', 'region'] },
        country_code: { type: 'string', description: '两位国家码,限定搜索范围。' },
        limit: { type: 'integer', default: 25 },
      },
    },
  },
  {
    name: 'meta_targeting_browse',
    description: '浏览定向类别(层级树状)。class 可选 demographics / interests / behaviors / life_events / industries 等——不填返回顶层。',
    inputSchema: {
      type: 'object',
      properties: {
        ad_account_id: { type: 'string' },
        class: { type: 'string' },
        limit: { type: 'integer', default: 100 },
      },
    },
  },
  {
    name: 'meta_targeting_validate',
    description: '校验 targeting 里的兴趣/行为 id 是否有效。targeting_list 形如 [{type:"interests", id:"6003107902433"}, ...]。',
    inputSchema: {
      type: 'object',
      required: ['targeting_list'],
      properties: {
        ad_account_id: { type: 'string' },
        targeting_list: { type: 'array', items: { type: 'object' } },
      },
    },
  },
  {
    name: 'meta_get_reach_estimate',
    description: '预估 targeting_spec 对应受众规模。用于建 adset 前 sanity check(定向是不是太窄/太宽)。',
    inputSchema: {
      type: 'object',
      required: ['targeting_spec'],
      properties: {
        ad_account_id: { type: 'string' },
        targeting_spec: { type: 'object' },
        optimize_for: { type: 'string' },
      },
    },
  },
  {
    name: 'meta_get_delivery_estimate',
    description:
      '更精细的预估:给定 optimization_goal + 预算 + 定向,返回每日结果数/CPM/CTR 范围。' +
      'currency 不填用账号默认(如 USD)。Lead Ads 可带 promoted_object={page_id}。',
    inputSchema: {
      type: 'object',
      required: ['targeting_spec', 'optimization_goal'],
      properties: {
        ad_account_id: { type: 'string' },
        targeting_spec: { type: 'object' },
        optimization_goal: { type: 'string' },
        currency: { type: 'string' },
        daily_budget: { type: 'integer' },
        bid_amount: { type: 'integer' },
        promoted_object: { type: 'object' },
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
