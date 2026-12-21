# XKHub

个人数据后台，集中管理模型收藏与 PSN 奖杯。

## Stack

- Next.js 16 App Router
- React + TypeScript
- Tailwind CSS
- shadcn/ui-style local components
- Supabase Postgres + Storage

## Current Modules

- `/`: 模型收藏总览，月度趋势支持数量 / 金额切换，展示系列和价格区间分布
- `/models`: 模型收藏录入、编辑、图片上传和筛选，使用 Supabase 数据
- `/games`: PSN 账户、游戏时长、奖杯进度、同步和快照

本月动态、统计分析、AI 助手和 PS 游戏购买页面已移除。历史数据库表和 SQL 脚本保留，不删除已有数据。

## Supabase Setup

Run these scripts in Supabase SQL Editor:

1. `database/init_model_items.sql`
2. `database/model_items_open_rls_policies.sql` if RLS blocks frontend CRUD
3. `database/alter_model_items_add_gifted_status.sql` if the table was created before `gifted` status was added
4. `database/init_psn.sql` for PSN game, playtime, trophy, and manual purchase tables
5. `database/alter_model_items_add_product_url.sql` for product URLs and the preorder default
6. `database/alter_psn_add_title_links.sql` if the PSN tables were created before trophy-title links were added

The model image Storage bucket defaults to `model-images`.

## Environment

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_SUPABASE_MODEL_IMAGES_BUCKET=model-images
SUPABASE_SERVICE_ROLE_KEY=
```

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000/models`.

## RAWG 游戏目录

管理员登录后，从 `/games` 点击「查游戏（RAWG）」进入 PS5 搜索。游戏目录不写入 Supabase、也不依赖 PSN 同步结果；站内管理员登录沿用 Supabase。点开游戏才加载详情和简介，通用发售日期不冒充 PS5 发售日期。

1. 通过 [RAWG API 页面](https://rawg.io/apidocs) 获取自己的 API Key。
2. 在本地 `.env.local` 或部署环境添加 `RAWG_API_KEY`，重启或重新部署。不要使用 `NEXT_PUBLIC_` 前缀，也不要提交真实密钥。
3. 验证「黑神话：悟空 / Black Myth: Wukong」「剑星 / Stellar Blade」的中英文查询，以及双平台游戏的 PS5 筛选。更多中文名取决于数据源；搜不到时可用英文原名。

## PSN Sync

Install the PSN schema in Supabase first:

```bash
# Run this file in the Supabase SQL Editor
database/init_psn.sql
```

Export PSN data locally without saving the NPSSO:

```bash
npm run psn:sync
```

The script reads `PSN_NPSSO` from the environment or stdin, exchanges it for PSN auth tokens, fetches played games and trophy data, and writes an ignored JSON export under `exports/psn/`.

For a light test run:

```bash
npm run psn:sync -- --max-trophy-titles 5
```

To also write fetched data into Supabase after the tables exist:

```bash
npm run psn:sync -- --sync-supabase
```

To save PSN refresh credentials for future server-side syncs:

```bash
npm run psn:sync -- --sync-supabase --save-tokens
```

After that, a server can sync without `PSN_NPSSO` by using the stored refresh token:

```bash
npm run psn:sync -- --sync-supabase --save-tokens --use-stored-tokens
```

By default PSN sync is lightweight: it fetches played games and trophy-title summaries, but skips individual trophy details. To fetch and write `psn_trophies` details too:

```bash
npm run psn:sync -- --include-trophies --sync-supabase
```

To write an existing export into Supabase without calling PSN again:

```bash
npm run psn:sync -- --from-file exports/psn/latest-supabase-sync.json --sync-supabase
```

By default the script does not store NPSSO or PSN auth tokens. Only use `--save-tokens` together with `--sync-supabase` if you intentionally want the server-side `psn_auth_tokens` table to store refresh credentials. The `/api/psn/sync` endpoint uses saved refresh credentials, and only needs `PSN_NPSSO` again if no token has been saved yet or the refresh token expires.

`psn_title_links` stores the mapping between played-game title IDs and trophy-title IDs. Re-run a Supabase sync after adding the table to backfill automatic matches.

## Verification

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## 账号与访问权限

- `/` 为独立公开首页；原图表总览移至 `/dashboard`，通过 `public_model_chart_data()` 读取汇总。首页右上角提供登录和管理员后台入口。
- `/dashboard`、`/models`、`/games` 和 PSN 接口仅允许已验证邮箱 `xk.ai@icloud.com` 的管理员访问；其他注册账号只能进入个人账号设置。
- 管理员判断由数据库 `is_admin()` 查询 Auth 用户记录完成，不能通过修改用户 metadata 或前端状态获得权限。
- 数据库权限迁移：`supabase/migrations/20261024112700_admin_auth_and_public_charts.sql`。已移除旧的前端文本密钥验证。
- `/login` 支持邮箱注册、密码登录、密码重设和通行密钥；`/account` 支持昵称、密码和通行密钥管理。
- Supabase Site URL 为 `https://www.xiaokai.wang`；邮箱回调允许该域名及 `http://localhost:3000` 的 `/auth/callback`。
- Passkey RP ID 为 `www.xiaokai.wang`，Origin 为 `https://www.xiaokai.wang`。本地可测试邮箱登录，但 Touch ID 注册和登录应在正式域名上完成，不能把 localhost 的凭据用于正式网站。
- Supabase Passkey API 仍为实验性；保留邮箱密码作为恢复方式。首次注册、邮箱验证和设备生物识别必须由账号本人完成。
- 正式开放邮箱注册前应配置自定义 SMTP；内置发信服务受收件人及发送频率限制。
