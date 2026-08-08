## REMOVED Requirements

### Requirement: 三种会议模式
**Reason**：会议助手不在客户端框架范围内。
**Migration**：删除会议入口与相关页面。

### Requirement: 录音与上传转写流水线
**Reason**：ASR/转写业务下线。
**Migration**：删除 meeting 服务与 IPC；配置中移除 `meetingAsrConfig` / Go 网关会议端口依赖。

### Requirement: 实时转写
**Reason**：实时 ASR 随会议能力移除。
**Migration**：删除 WebSocket 实时转写客户端。

### Requirement: 归档尽力而为
**Reason**：会议音频归档随会议能力移除。
**Migration**：删除本地归档路径配置与实现。
