## Why

微光桌面端当前绑定 CRM 话术分析能力与 PHP Ticket 登录；业务要收敛为可复用的 Electron 客户端框架，并把认证对接到同级 `go-admin-master`（已具备 Ticket SSO + `getinfo`），以便后续按需挂载新业务而非继续维护粉够话术链路。

## What Changes

- **BREAKING**：登录后端从 CRM（`/Public/createTicket|pollTicket|ticketAuth`、`orbUserProfile`）切换为 `go-admin-master` Ticket SSO（`/api/v1/sso/ticket*`）与资料接口 `GET /api/v1/getinfo`（Bearer JWT）。
- **BREAKING**：移除话术分析 / Crew / 截图分析 / 会议助手等业务能力（代码、IPC、配置键与 OpenSpec 领域），主窗口保留可登录进入的壳与占位首页。
- 保留窗口链路：`login` → `chat`（主壳）→ `orb`（悬浮球）→ `orb-workbench`（工作台壳）；登出仍回到登录。
- 悬浮球保留壳能力（显隐、萌宠/菜单、工作台定位）；去掉依赖话术分析的菜单项与 IPC。
- 配置默认指向本地联调：`http://localhost:8000`（可经 `ENV`/配置切换）。
- 更新 `openspec/config.yaml`、README 与领域规格，使之与「客户端框架 + go-admin 登录」一致。

## 非目标（Non-goals）

- 不在本变更实现账号密码直登桌面端（仍走浏览器 Ticket SSO）。
- 不改造 `go-admin-master` 后端契约（以既有 `ticket-sso` / `getinfo` 为准）。
- 不重做 UI 视觉体系、不新增业务 Agent、不迁移历史话术/会议数据。
- 不在本变更完成 NSIS 发版流程改造（`release` 仅做必要配置清理，行为保持可打包）。

## Capabilities

### New Capabilities

- （无）本变更不新增独立产品能力域；壳能力仍落在既有 `auth` / `orb` / `release`。

### Modified Capabilities

- `auth`：Ticket 创建/轮询/授权页与用户资料端点改为 go-admin；响应字段与取证方式对齐（poll 取 `token`，资料用 `getinfo` + Bearer；不再依赖 CRM `desk_jwt` Query）。
- `orb`：去掉「截图提问」等话术分析相关菜单/联动要求；保留悬浮球与工作台壳行为。
- `fengou`：**移除**该能力域（话术/图库/分析锁等需求作废）。
- `meeting`：**移除**该能力域（会议录音/ASR 需求作废）。
- `release`：仅清理对已删业务路径的引用（若有）；发版主路径不变。

## Impact

- **影响层**：`config`（BASE_URL / ticket / profile）、`main`（auth、ipc、services 删除/瘦身、app-shell）、`preload`（去掉业务通道）、`renderer`（login 适配、主壳占位、AgentsHub/fengou/meeting 删除）、`shared`（IPC/类型收敛）。
- **涉及 OpenSpec 领域**：`auth`、`orb`、`fengou`（删）、`meeting`（删）、`release`（轻量）、`openspec/config.yaml`。
- **外部系统**：联调依赖已启动的 `go-admin-master`（默认 `:8000`）与 `go-admin-react` 浏览器授权页可用。
- **兼容性**：旧 CRM token / 本地会话在升级后视为无效，需重新 Ticket 登录。
