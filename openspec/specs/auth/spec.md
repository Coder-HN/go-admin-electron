# auth

## Purpose

go-admin Ticket SSO 登录、JWT 会话持久化、登出与回到登录壳。

代码入口：`main/ipc/auth.ipc.ts`、`main/services/auth/`、`main/services/app/app-shell.ts`、`renderer/login/`、`config/default.ts`

## Requirements

### Requirement: Ticket 浏览器登录
系统 SHALL 通过 go-admin Ticket SSO 完成桌面登录：创建 ticket、用系统浏览器打开授权页，并轮询 ticket 状态，直至成功、过期、拒绝或超时。创建/轮询/授权 URL 与字段 MUST 对齐 `go-admin-master`（`ticket_id`、poll 成功时的 `token`），MUST NOT 再依赖 CRM `/Public/*` 登录接口。

#### Scenario: 用户完成浏览器授权
- **GIVEN** 用户在登录页且尚未登录，且 go-admin 可访问
- **WHEN** 用户发起浏览器登录并在授权页完成确认
- **THEN** 应用从 poll 拿到 JWT，并进入主壳（主窗口 + 悬浮球）

#### Scenario: 轮询超时或被拒绝
- **GIVEN** ticket 正在轮询中
- **WHEN** ticket 过期、被拒绝或轮询超时
- **THEN** 不进入主壳，用户仍停留在登录流程

### Requirement: 会话持久化
系统 MUST 将成功拿到的 JWT 落盘；冷启动时若仍在配置的保留期内则恢复，否则 MUST 清除 token。恢复会话时 MUST 使用 Bearer 调用 `getinfo` 校验，MUST NOT 使用 Query token（含历史 `desk_jwt`）。

#### Scenario: 有效 token 冷启动
- **GIVEN** 本地已存 token，且未超过配置的保留天数
- **WHEN** 登录页挂载且 `getinfo` 成功
- **THEN** 用户无需再次点击登录即可进入主壳

### Requirement: 登出回到登录壳
登出 MUST 清除会话（内存与磁盘）、关闭主窗口与悬浮球，并重新显示登录窗口。

#### Scenario: 用户确认退出登录
- **GIVEN** 用户已在主窗口登录
- **WHEN** 用户确认退出登录
- **THEN** 会话被清除，主窗口与悬浮球关闭，显示登录窗口

### Requirement: 无效会话清除认证
当拉取用户资料表明会话无效时，系统 MUST 清除认证状态，并将用户视为未登录。

#### Scenario: 拉取资料认证失败
- **GIVEN** 存在内存或磁盘中的 token
- **WHEN** `getinfo` 因 HTTP 错误或接口失败状态失败
- **THEN** 会话被清除，用户不再被视为已登录

### Requirement: 用户资料取自 getinfo
登录后与冷启动校验 MUST 使用 `GET /api/v1/getinfo`，请求头带 `Authorization: Bearer <token>`。系统 MUST NOT 再调用 CRM `orbUserProfile`。

#### Scenario: 登录成功后拉取资料
- **GIVEN** poll 已返回业务 JWT
- **WHEN** 主进程拉取用户资料
- **THEN** 请求发往配置的 getinfo 地址且鉴权为 Bearer，成功后进入或保持主壳
