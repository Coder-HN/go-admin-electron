## 1. 配置

- [ ] 1.1 `config/default.ts`：oauth authorize/token URL、client_id、redirect_uri（127.0.0.1:53682/callback）；删除 ticket URL
- [ ] 1.2 验证：导出可被 main 引用

## 2. 主进程 OAuth 流

- [ ] 2.1 实现 PKCE S256 + state；loopback 短暂监听 callback
- [ ] 2.2 换 token 后 `setAuthToken` + prefetch getinfo；失败/超时有提示
- [ ] 2.3 IPC `AUTH_LOGIN` 接到新实现；登出逻辑不变
- [ ] 2.4 验证：联调 go-admin 可进主壳（或至少拿到 token）

## 3. 文档与规格

- [ ] 3.1 同步 `openspec/specs/auth`、README、config.yaml 登录说明
- [ ] 3.2 `npm test` / `npm run build`
