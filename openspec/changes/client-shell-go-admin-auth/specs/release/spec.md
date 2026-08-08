## ADDED Requirements

### Requirement: 发版不依赖已删业务路径
发版与自动更新 MUST NOT 依赖已移除的 fengou / meeting / crew 源码路径；`npm run make` / `npm run publish:release` SHALL 在框架代码集上可完成（feed URL 可仍指向既有 CDN 配置）。

#### Scenario: 框架代码可打包
- **GIVEN** 话术与会议业务代码已删除
- **WHEN** 执行打包相关脚本（或至少 `npm run build`）
- **THEN** 构建不因缺失已删模块而失败
