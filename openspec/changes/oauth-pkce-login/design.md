## Context

后端改为 OAuth AS。ai-win 需用公共客户端 PKCE 完成浏览器授权并换 JWT。

## Goals / Non-Goals

**Goals:** 生成 verifier/challenge → 开浏览器 authorize → loopback 收 code → token → `setAuthToken` → 进壳。

**Non-Goals:** refresh、自定义协议、改 UI 品牌。

## Decisions

### 1. Loopback `http://127.0.0.1:53682/callback`
与 go-admin 白名单一致；主进程临时 HTTP server 收一次 callback 后关闭。

### 2. 替换 `ticket-login.ts` 为 oauth 流
保留 `startTicketLoginFlow` 对外函数名或改为 `startOAuthLoginFlow` 并改 IPC 映射一处；优先改实现、IPC 名可保留 `AUTH_LOGIN` 以少动 preload。

### 3. state 防 CSRF
随机 state，callback 校验。

## Risks / Trade-offs

- [端口占用] → 启动失败提示用户关占用或改配置。
- [用户关浏览器] → 超时后停听并提示。

## Migration Plan

与 go-admin 同批发布；清旧 token 后重新登录。

## Open Questions

无。
