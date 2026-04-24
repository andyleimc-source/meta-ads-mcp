# meta-ads-mcp

在 Claude Desktop / Cursor / Claude Code 里直接查 Meta(Facebook/Instagram)广告投放数据和 Lead Ads 线索的 MCP server。

**只读**、**单 token**、**零后端依赖**:你配一个 Meta System User Token,就能用自然语言问"昨天 XX 广告账号花了多少钱"、"列一下最近一周每个 campaign 的 ctr"、"拉一下 XX 表单所有 leads"。

## Features

- 15 个命名 tool + 1 个 raw 逃生舱 —— 覆盖 Marketing API + Lead Ads 最常用路径
- Page Access Token 自动派生并缓存(Lead Ads endpoint 不用手动切 token)
- 单账号/单 Page 场景自动解析默认 id,同事只配一个 token 就能用
- 无 App Review 要求 —— token 由 Business Manager 系统用户生成,永不过期
- stdio transport,完全本地运行,token 不出机器

## Tool 清单

| Tool | 说明 |
|---|---|
| `meta_whoami` | 当前 token 主体 + 权限 |
| `meta_list_ad_accounts` | 可访问的广告账号 |
| `meta_list_pages` | 可管理的 Page |
| `meta_list_campaigns` | 广告活动列表(可按 status 过滤) |
| `meta_list_adsets` | 广告组列表(按 account 或 campaign) |
| `meta_list_ads` | 广告列表(按 account / campaign / adset) |
| **`meta_get_insights`** | ★ 效果数据 spend/impressions/clicks/ctr/cpc/actions,支持 4 层级 + breakdowns + time_increment |
| `meta_list_leadgen_forms` | Page 下的 Lead Ads 表单 |
| `meta_get_form` | 表单详情(含 questions) |
| **`meta_get_leads`** | ★ 拉表单下的 leads(含 field_data + campaign 关联) |
| `meta_get_ad_leads` | 某个 ad 产生的 leads |
| `meta_list_custom_audiences` | 自定义受众 |
| `meta_get_ad_creative` | 创意素材详情 |
| `meta_list_bm_assets` | BM 下广告账号/Page/系统用户汇总 |
| `meta_raw_call` | 逃生舱 — 直调任意 Graph API path |

## 前置:拿到 System User Token

Meta 的 System User Token 永不过期,权限范围精确,适合做服务端集成。以下是一次性配置(~5 分钟):

1. 进 [Business Manager](https://business.facebook.com/settings) → **用户 / 系统用户** → **添加**
2. 起个名(如 `ads-sync`),角色选 **Admin**
3. 在系统用户详情页,**添加资产**:勾广告账号(权限"管理广告账号"或只读"查看业绩")和公共主页(权限"管理主页")
4. **已安装应用** tab → **添加应用** → 选一个 Meta Developer App(没有就去 [developers.facebook.com](https://developers.facebook.com) 建一个,类型选 Business。App 不需要 App Review)
5. 点 **生成口令(Generate New Token)**:
   - 选择刚才的 App
   - 过期时间 **永不过期**
   - 勾权限:`ads_read` + `leads_retrieval` + `pages_show_list` + `pages_read_engagement` + `pages_manage_metadata`(如果要做写操作加 `ads_management`)
6. 复制 token —— **只显示这一次**,立刻保存

## 安装

```bash
git clone https://github.com/andyleimc-source/meta-ads-mcp
cd meta-ads-mcp
npm install
cp .env.example .env
# 把 token 粘进 .env 的 META_SYSTEM_TOKEN=
```

冒烟测一下:

```bash
node smoke-test.mjs
```

看到 6 个 ✓ 就通了。

## 配 MCP Client

### Claude Desktop

编辑 `~/Library/Application Support/Claude/claude_desktop_config.json`(macOS):

```json
{
  "mcpServers": {
    "meta-ads": {
      "command": "node",
      "args": ["/absolute/path/to/meta-ads-mcp/src/index.js"],
      "env": {
        "META_SYSTEM_TOKEN": "EAA..."
      }
    }
  }
}
```

重启 Claude Desktop,在对话里能看到 `meta-ads` server 的 🔌 图标。

### Cursor

编辑 `~/.cursor/mcp.json` 或项目下 `.cursor/mcp.json`,格式同上。

### Claude Code

```bash
claude mcp add meta-ads node /absolute/path/to/meta-ads-mcp/src/index.js \
  -e META_SYSTEM_TOKEN=EAA...
```

## 配置(.env 或 MCP client env 块)

| 环境变量 | 必填 | 说明 |
|---|---|---|
| `META_SYSTEM_TOKEN` | ✅ | BM 系统用户永不过期 token |
| `DEFAULT_AD_ACCOUNT_ID` | 可选 | `act_xxx`。不填则 tool 调用需传;单账号场景自动解析 |
| `DEFAULT_PAGE_ID` | 可选 | 不填则自动解析(单 page 场景) |
| `DEFAULT_BUSINESS_ID` | 可选 | `meta_list_bm_assets` 依赖此项 |
| `META_API_VERSION` | 可选 | 默认 `v21.0` |

## 使用示例(在 Claude Desktop 里说)

- "Meta 昨天整个账号花了多少钱?"
- "过去 7 天每个 campaign 的消耗和 ctr,按消耗降序"
- "列一下所有活跃的 Lead Ads 表单,哪个收了最多 lead"
- "拉一下 Become a partner 表单最近 20 条 leads,只要姓名/email/公司/国家"
- "按国家拆分过去 30 天的消耗"(自动用 breakdowns)
- "show me the ad creative for ad 120245..."(自动调 `meta_list_ads` + `meta_get_ad_creative`)

## FAQ

**Q: Page 相关接口报 `(#190) This method must be called with a Page Access Token`?**
A: 正常。本 server 会自动派生 Page Token(先用 system token 调 `{page_id}?fields=access_token` 拿 page token 并缓存)。如果仍失败,说明系统用户的 Page 资产分配里少勾了对应权限。

**Q: 看到 `Multiple ad accounts accessible — pass ad_account_id` 错误?**
A: token 能访问多个账号,自动推导不了默认值。要么在 `.env` 设 `DEFAULT_AD_ACCOUNT_ID=act_xxx`,要么在 tool 调用里显式传 `ad_account_id`。

**Q: 需要 App Review 吗?**
A: 不需要。System User Token + token 持有者是 App 的 admin/developer,开发模式下就能调用所有相关接口。

**Q: 会不会花钱?**
A: 本 MCP 只读。没有任何 tool 会创建/修改广告、改 budget、发线索邮件。但如果你勾了 `ads_management` 权限并调 `meta_raw_call` 打 POST 到 write endpoint,会花钱 —— 自己注意。

**Q: 哪些 endpoint 不可用?**
A: 参见 [meta_api_explorer/CATALOG.md](../meta/meta_api_explorer/CATALOG.md) 不可用章节。主要是 `page_feed` / `page_insights` / `page_conversations` 要额外权限。

**Q: token 粘到 `.env` 会被 commit 吗?**
A: `.env` 已在 `.gitignore`。也**不要**把 token 粘到 chat 窗口 / issue / PR。

## 开发 / 调试

```bash
npm run dev       # --watch 自动重启
npm run inspect   # 用官方 MCP Inspector GUI 调试 tool
```

## License

MIT

## 路线图

- npm publish 支持 `npx meta-ads-mcp`
- HTTP SSE transport(给远程同事用)
- 写操作 tool(发广告 / 改 budget / 暂停) —— 独立 opt-in,避免误操作
- Async Insights Job(大账号用)
