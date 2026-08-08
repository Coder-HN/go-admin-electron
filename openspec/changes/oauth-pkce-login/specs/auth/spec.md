## MODIFIED Requirements

### Requirement: Ticket 浏览器登录
系统 SHALL 通过 OAuth 2.0 Authorization Code + PKCE（S256）完成桌面登录：生成 `code_verifier`/`code_challenge` 与 `state`，用系统浏览器打开 go-admin authorize URL，在配置的 loopback `redirect_uri` 接收 `code`，再调用 token 端点用 `code_verifier` 换取 `access_token`（业务 JWT）。MUST NOT 再调用 Ticket SSO（`/api/v1/sso/ticket*`）。

#### Scenario: 用户完成浏览器授权
- **GIVEN** 用户在登录页且尚未登录，且 go-admin OAuth 可用
- **WHEN** 用户发起浏览器登录并在授权页完成同意
- **THEN** 应用换到 JWT，并进入主壳（主窗口 + 悬浮球）

#### Scenario: 轮询超时或被拒绝
- **GIVEN** 已打开授权浏览器或正在等待 callback
- **WHEN** 用户拒绝、超时或 state 不匹配
- **THEN** 不进入主壳，用户仍停留在登录流程

### Requirement: 会话持久化
系统 MUST 将成功拿到的 JWT 落盘；冷启动时若仍在配置的保留期内则恢复，否则 MUST 清除 token。恢复会话时 MUST 使用 Bearer 调用 `getinfo` 校验，MUST NOT 使用 Query token。

#### Scenario: 有效 token 冷启动
- **GIVEN** 本地已存 token，且未超过配置的保留天数
- **WHEN** 登录页挂载且 `getinfo` 成功
- **THEN** 用户无需再次点击登录即可进入主壳

### Requirement: 用户资料取自 getinfo
登录后与冷启动校验 MUST 使用 `GET /api/v1/getinfo`，请求头带 `Authorization: Bearer <token>`。

#### Scenario: 登录成功后拉取资料
- **GIVEN** token 端点已返回 access_token
- **WHEN** 主进程拉取用户资料
- **THEN** 请求发往 getinfo 且鉴权为 Bearer，成功后进入或保持主壳
