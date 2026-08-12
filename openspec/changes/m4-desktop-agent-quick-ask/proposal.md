## Why

总体规划 M4 要求 Electron 悬浮球快捷提问与 Web 共用 `POST /api/v1/agent/chat`，不得直连 mini-agent。工作台目前仍是占位文案，无法演示桌面 ChatOps。

## What Changes

- 工作台 `OrbChat` 改为快捷提问：输入 → 主进程带 Bearer 调 go-admin agent/chat → 展示 reply / session_id
- 同会话多轮复用 `session_id`；可选外链打开 Web「会话轨迹」
- 配置增加 `agentChatApi`（及可选 Web trail URL）
- 更新 `orb` 规格：工作台 MUST 挂代理，MUST NOT 直连 Agent
- **Non-goals**：新 BrowserWindow、完整主窗聊天 App、PKCE 迁移、Electron 内嵌轨迹表、改 go-admin

## Capabilities

### New Capabilities

（无）

### Modified Capabilities

- `orb`：工作台从占位变为经控制面的 Agent 快捷提问

## Impact

- `config/default.ts`、`main/services/auth/`（或同级薄模块）、`main/ipc/auth.ipc.ts`、`shared/types/*`、`preload/orb-workbench.ts`、`renderer/orb/OrbChat.tsx`
- 依赖：go-admin `:8000` + mini-agent `:8001` 已启动且用户已登录
