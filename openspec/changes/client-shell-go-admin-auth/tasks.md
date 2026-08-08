## 1. Config：指向 go-admin

- [x] 1.1 将 `config/default.ts` 的 `local`（及联调默认）`BASE_URL` 改为 `http://localhost:8000`；ticket/profile URL 映射到 `/api/v1/sso/ticket`、`/poll`、`/auth`、`/api/v1/getinfo`
- [x] 1.2 删除或停用 CRM 专用键：`crew*`、`meetingAsrConfig`、`GO_GATEWAY_PORT`、`crewAuditJwtSalt` 等（无引用后删除）
- [x] 1.3 验证：TypeScript 能解析新配置导出，无悬空 import

## 2. Main auth：适配 Ticket SSO + getinfo

- [x] 2.1 改写 `main/services/auth/ticket-login.ts`：解析 `ticket_id`、auth 查询参数、poll `status`/`token`（对齐 go-admin envelope）
- [x] 2.2 改写 `main/services/auth/desk-auth.ts`（及会话相关）：资料改为 Bearer + `getinfo`；去掉 Query `desk_jwt` / CRM salt 路径
- [x] 2.3 清理 `auth.ipc` / 登录成功进壳路径，确保登出仍关主窗+球并回登录
- [x] 2.4 验证：有 go-admin 时手工 Ticket 登录拿到 token；无服务时 create 失败有明确提示

## 3. 剔除业务（main / shared / preload）

- [x] 3.1 删除或停用 `main/services/{crew,fengou,meeting,capture}` 及 `main/ipc/meeting.ipc.ts`；从注册表摘掉对应 IPC
- [x] 3.2 瘦身 `main/ipc/orb.ipc.ts`、`chat.ipc.ts`：去掉图库/分析/截图提问通道
- [x] 3.3 收敛 `shared/types/ipc.ts`、`orb-preload.ts` 与 `shared/fengou`、`shared/crew`（删除或清空）
- [x] 3.4 更新 `preload/*`：仅保留壳所需 API
- [x] 3.5 验证：主进程启动不因缺失业务模块报错

## 4. Renderer：壳 + 占位

- [x] 4.1 `AgentsHub` / `ChatView` 去掉 fengou/meeting 入口，改为占位首页
- [x] 4.2 删除 `renderer/chat/{fengou,audit,meeting}`；工作台/OrbChat 改为占位或精简壳
- [x] 4.3 悬浮球菜单去掉「截图提问」；保留工作台/关闭
- [x] 4.4 验证：登录后主壳与悬浮球可开；无话术/会议入口

## 5. OpenSpec / 文档 / 测试

- [x] 5.1 将 delta 同步进 `openspec/specs/{auth,orb}`；删除或归档主规格 `fengou`、`meeting`；更新 `openspec/config.yaml` 上下文
- [x] 5.2 更新 README：产品定位为客户端框架 + go-admin 登录联调说明
- [x] 5.3 跑 `npm test`；必要时补 auth 字段解析单测
- [x] 5.4 验证：`npm run build` 通过；手工路径：go-admin 起服 → 桌面 Ticket 登录 → 主壳
