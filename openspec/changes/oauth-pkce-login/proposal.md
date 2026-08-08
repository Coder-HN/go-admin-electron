## Why

go-admin-master 将桌面登录改为 OAuth 2.0 Authorization Code + PKCE 并移除 Ticket；ai-win 必须同步，否则无法登录。

## What Changes

- **BREAKING**：去掉 Ticket create/poll/auth 调用；改为 PKCE（S256）+ 系统浏览器 authorize + 本机 loopback 收 `code` + token 端点换 `access_token`。
- 配置：`client_id=ai-win`、`redirect_uri=http://127.0.0.1:53682/callback`、authorize/token URL 指向 go-admin。
- 会话：仍把业务 JWT 写入 `auth-session`；`getinfo` 仍 Bearer。
- 更新 `openspec/specs/auth` 与 README。

## 非目标（Non-goals）

- 不实现 refresh_token、不内嵌 WebView 密码框、不改悬浮球壳以外业务。

## Capabilities

### New Capabilities

- （无独立新域）

### Modified Capabilities

- `auth`：登录流改为 OAuth Code + PKCE；资料仍 getinfo。

## Impact

- **影响层**：`config`、`main/services/auth`、`preload`/`renderer/login`（文案可微调）、`openspec`。
- **依赖**：同级 go-admin-master change `oauth-auth-code-pkce` 已实现端点。
