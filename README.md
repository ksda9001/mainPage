# MainPage

[English](README.en.md) · 简体中文

Fluent Design 2 风格的网站门户，用来展示、分类和跳转到其他网站。项目包含单管理员登录、在线编辑后台、Cloudflare Worker API、Cloudflare D1 数据库迁移和静态资源部署配置。

## 功能

- 公开门户：首页即网站列表，支持搜索、分类筛选、推荐网站、标签和外链打开。
- 单管理员后台：访问 `#admin` 登录后可新增、编辑、删除网站条目。
- 发布控制：条目支持 `已发布` 和 `草稿`，公开门户只显示已发布内容。
- Fluent Design 2：使用 `@fluentui/react-components`，包含清晰层级、Segoe UI 字体、轻量 acrylic 顶栏、8px 半径和可访问焦点状态。
- Cloudflare 部署：Worker Static Assets + D1，前端和 API 同源部署。

## 本地开发

需要 Node.js 22 或更高版本；仓库提供 `.nvmrc`，可直接使用 Node 24。

```bash
nvm use
npm install
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run dev
```

然后打开 Wrangler 输出的本地地址，默认是 `http://localhost:8787`。后台入口是 `/#admin`。

如果只想快速调 UI，可以运行 `npm run dev:ui`，但该模式不提供 Worker API。

`.dev.vars` 示例：

```ini
ADMIN_USERNAME=admin
ADMIN_PASSWORD=change-this-before-deploy
SESSION_SECRET=replace-with-at-least-32-random-characters
```

## Cloudflare 部署

1. 登录 Wrangler：

```bash
npx wrangler login
```

2. 创建 D1 数据库：

```bash
npm run db:create
```

把命令输出里的 `database_id` 替换到 `wrangler.jsonc` 的 `d1_databases[0].database_id`。

3. 设置后台登录密钥：

```bash
npm run secret:username
npm run secret:password
npm run secret:session
```

`SESSION_SECRET` 建议使用 32 位以上随机字符串。也可以设置 `ADMIN_PASSWORD_HASH` 代替 `ADMIN_PASSWORD`，值为管理员密码的 SHA-256 hex。

4. 应用远程 D1 迁移：

```bash
npm run db:migrate:remote
```

5. 构建并部署：

```bash
npm run build
npm run deploy
```

## 常用命令

```bash
npm test          # 运行 Vitest
npm run typecheck # TypeScript 检查
npm run build     # Vite 构建 + Wrangler dry-run
npm run dev       # 本地 Worker + 静态资源 + API
npm run deploy    # 部署到 Cloudflare Workers
```

## 结构

```text
src/client/              React + Fluent UI 前端
src/shared/site.ts       站点数据类型、校验、过滤和排序
src/worker/              Cloudflare Worker API、登录会话、D1 仓库
migrations/              D1 SQL 迁移
wrangler.jsonc           Cloudflare Worker、Static Assets、D1 配置
```

## 参考

- Cloudflare Workers Static Assets: https://developers.cloudflare.com/workers/static-assets/
- Cloudflare D1 migrations: https://developers.cloudflare.com/d1/reference/migrations/
- Fluent UI React: https://react.fluentui.dev/

## 维护与数据保护

- 生产数据保存在 D1 中。更新部署前先确认已有的 D1 绑定及迁移记录，备份现有数据；首次创建数据库的流程不应用于已有实例。
- `.dev.vars` 仅供本地使用，不要提交实际管理员密码或会话密钥；生产秘密应由 Cloudflare Secret 管理。不要公开后台或草稿数据。
- `npm run build` 包含类型检查、前端构建与 Wrangler dry-run，不会发布。上线前确认测试通过。

## 许可

未发现独立 LICENSE；使用和再分发前请确认授权。
