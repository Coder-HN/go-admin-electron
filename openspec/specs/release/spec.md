# release

## Purpose

自动更新（打包后的 Windows）与发版产物约定。

代码入口：`main/services/app/app-updater.ts`、`main/ipc/update.ipc.ts`、`renderer/components/UpdateReadySnackbar.tsx`、`shared/release/`、`scripts/publish-release.mjs`、`README.md`

## Requirements

### Requirement: 仅打包 Windows 支持自动更新
自动更新 MUST 仅在打包后的 Windows 上运行。不支持的环境中手动检查 MUST 明确提示当前环境不支持自动更新。

#### Scenario: 开发态或非 Windows 检查
- **GIVEN** 应用不是打包后的 Win32 构建
- **WHEN** 用户检查更新
- **THEN** 提示当前环境不支持自动更新

### Requirement: 检查与下载更新
手动检查 MUST 在已是最新时明确告知，或在发现新版本时经历发现/下载/就绪等状态。打包 Win32 启动后，应用 SHALL 短暂延迟后自动检查，并定期复查；发现新版本时 SHALL 在后台下载。

#### Scenario: 已是最新版本
- **GIVEN** 打包应用已处于 feed 最新版本
- **WHEN** 用户执行手动检查更新
- **THEN** 提示当前已是最新版本

### Requirement: 安装待应用更新
下载就绪后，UI MUST 提供安装（重启并应用）。若无可安装更新，安装 MUST 以明确错误失败。

#### Scenario: 用户从提示条安装
- **GIVEN** 打包应用已有待安装的已下载更新
- **WHEN** 用户在更新提示条点击安装
- **THEN** 应用退出并应用更新

### Requirement: 发版 staging 约定
发版 SHALL 提升 `package.json` 的 version，在 `out/publish-staging/` 产出安装包与 feed 产物，并按文档完成 CDN 上传与后台 `DESKTOP_RELEASE` 同步。

#### Scenario: publish:release 成功
- **GIVEN** 版本号已提升
- **WHEN** `npm run publish:release` 成功完成
- **THEN** staging 中包含可上传 CDN 的安装包与 Windows NSIS feed 文件

### Requirement: 发版不依赖已删业务路径
发版与自动更新 MUST NOT 依赖已移除的 fengou / meeting / crew 源码路径；`npm run make` / `npm run publish:release` SHALL 在框架代码集上可完成（feed URL 可仍指向既有 CDN 配置）。

#### Scenario: 框架代码可打包
- **GIVEN** 话术与会议业务代码已删除
- **WHEN** 执行打包相关脚本（或至少 `npm run build`）
- **THEN** 构建不因缺失已删模块而失败
