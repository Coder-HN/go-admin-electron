## Context

登录后 JWT 在主进程 `globalThis.userToken`；`desk-auth` 已用 Bearer 调 getinfo。工作台窗口经 `orb-workbench` preload 暴露 `orbAPI`。go-admin 已有 chat + trail 代理。

## Goals / Non-Goals

**Goals**

- 工作台提问只打 `${BASE_URL}/api/v1/agent/chat`
- 主进程 fetch + Bearer；渲染层不持有 token
- UI：消息输入、发送、展示 reply、可复制 session_id、续聊带 session_id
- 可选：用已有 `openExternalUrl` 打开 React 轨迹页

**Non-Goals**

- 新建提问专用窗口
- 直连 `:8001`
- 实现 PKCE（另 change）

## Decisions

1. **复用工作台**，改 `OrbChat`，不新增窗口。
2. **IPC** `AUTH_AGENT_CHAT`（或 `agent:chat`）：payload `{ message, session_id? }` → `{ ok, reply?, session_id?, message? }`。
3. **HTTP 助手**放 `desk-auth.ts` 旁或同文件薄函数 `postAgentChat`，复用 `ensureDeskAuthToken`。
4. **Web trail**：`webTrailUrl = http://localhost:9528/agent/session-trail?session_id=`（可配置）；无则按钮隐藏。

## Risks / Trade-offs

- [未登录] → 返回可读错误，引导走现有登录壳  
- [上游慢] → 沿用 agent timeout；UI 显示 loading  

## 延后

- 主窗 ChatView 同挂代理
- PKCE（`oauth-pkce-login`）
