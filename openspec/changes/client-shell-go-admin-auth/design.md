## Context

ai-win 现为 CRM Ticket 登录 + 话术（fengou）/ 会议业务的 Electron 客户端。同级 `go-admin-master` 已落地 Ticket SSO（create / auth HTML / confirm / poll）与 `getinfo`。本设计将桌面端收敛为可登录的客户端框架，认证改打 go-admin，删除业务域代码与规格。

约束：保持 `login → chat → orb → orb-workbench` 窗口链与现有 auth IPC 外形；`shared` 不引入 Electron；不改 go-admin 契约。

## Goals / Non-Goals

**Goals:**

- 配置与 auth 服务对接 `go-admin-master` Ticket SSO；资料用 `getinfo` + Bearer。
- 删除 fengou / meeting / crew / capture 业务，主壳与悬浮球壳可运行。
- 更新 OpenSpec 主规格与 README，与框架定位一致。

**Non-Goals:**

- 桌面端账号密码直登、go-admin 后端改动、新业务 Agent、发版流水线大改。

## Decisions

### 1. 继续 Ticket 浏览器 SSO，不改为桌面密码框

- **选择**：沿用「创建 ticket → 系统浏览器授权 → 轮询取 JWT」。
- **理由**：与 go-admin `ticket-sso` 一致，密码/验证码留在浏览器；改动集中在 URL 与字段映射。
- **备选**：`POST /api/v1/login` 直登 — 需桌面验证码 UX，本次不做。

### 2. 配置键名保留，值改为 go-admin 路径

- **选择**：保留 `loginTicketCreateApi` / `loginTicketStatusApi` / `loginWebBaseUrl` / `userInfoApi` 等键；`local` 默认 `http://localhost:8000`。
- **映射**：
  - create → `GET|POST /api/v1/sso/ticket` → `data.ticket_id`
  - auth → `/api/v1/sso/ticket/auth?ticket_id=`
  - poll → `/api/v1/sso/ticket/poll?ticket_id=` → `status=success` 时 `data.token`
  - profile → `GET /api/v1/getinfo` + `Authorization: Bearer`
- **理由**：preload/renderer 登录入口可少改。
- **备选**：全新 config 键 — 扩散面大，不取。

### 3. 删除业务树，主壳留占位首页

- **选择**：删除 `renderer/chat/fengou|audit|meeting`、`main/services/{crew,fengou,meeting,capture}`、相关 IPC；`AgentsHub` / `ChatView` 改为空壳或「暂无业务」占位。
- **理由**：满足「剔除话术分析、留框架」；避免半删导致死引用。
- **备选**：仅隐藏入口保留代码 — 违反收敛原则，不取。

### 4. 悬浮球保留壳，去掉分析菜单

- **选择**：保留球/工作台窗口与托盘；扇形菜单去掉「截图提问」等 fengou 动作；工作台可显示占位内容。
- **跨窗口**：登录成功仍 `enterMainShellAfterLogin`；登出关主窗+球；无分析锁。

### 5. 取证仅 Bearer，废弃 Query `desk_jwt`

- **选择**：主进程请求只带 `Authorization: Bearer`；删除 CRM salt / Query token 路径。
- **理由**：对齐 go-admin「Query token 拒绝」。

## Risks / Trade-offs

- [旧会话/CRM JWT 失效] → 清除本地 token，引导重新 Ticket 登录。
- [poll 字段 `ticket` vs `ticket_id` 不一致] → 适配层同时认 go-admin `ticket_id`，单测覆盖解析。
- [删除面大导致编译失败] → 按 tasks 分批删并 `npm test` / `npm run build` 门禁。
- [工作台过空] → 占位文案即可，不假装业务。

## Migration Plan

1. 改 `config/default.ts`（local → `:8000`），适配 `ticket-login` / `desk-auth`。
2. 删业务模块与 IPC，收敛主壳 UI。
3. 更新 `openspec/specs/*`、`config.yaml`、README。
4. 联调：起 go-admin → `npm run dev` → Ticket 登录 → 进主壳。
5. 回滚：恢复 CRM URL 与业务目录（git）；本变更视为 **BREAKING**，不做平滑双后端。

## Open Questions

- 生产 `BASE_URL` 最终域名（暂以 local 联调为准，prod 可先占位或同结构替换）。
- 产品展示名是否仍用「微光/粉够」——本变更不强制改品牌，仅 README 标明框架定位。
