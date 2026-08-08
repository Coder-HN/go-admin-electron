## REMOVED Requirements

### Requirement: 隔离的截图图库
**Reason**：客户端收敛为框架，不再提供话术截图图库。
**Migration**：删除 fengou 图库 UI/IPC；后续新业务自行定义媒体能力。

### Requirement: 一键微信截图分析
**Reason**：话术分析能力整体下线。
**Migration**：悬浮球菜单不再暴露截图提问；删除 capture/crew 分析路径。

### Requirement: 全局唯一分析锁
**Reason**：无分析流水线后锁无意义。
**Migration**：删除分析锁相关状态与 toast。

### Requirement: 分析进度与话术展示
**Reason**：话术/RAG/进度 UI 随业务移除。
**Migration**：主壳与工作台改为占位；删除 crew 请求与话术卡片。
