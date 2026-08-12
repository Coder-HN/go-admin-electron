## 1. 规格与配置

- [x] 1.1 合并 delta 到 `openspec/specs/orb/spec.md`；更新 `openspec/config.yaml` 上下文
- [x] 1.2 `config/default.ts` 增加 `agentChatApi` 与可选 `webSessionTrailBase`

## 2. 主进程与桥接

- [x] 2.1 实现 `postAgentChat`（Bearer + 信封解析）
- [x] 2.2 IPC + preload `agentChat`；扩展 `orb-preload` 类型

## 3. UI 与收尾

- [x] 3.1 重写 `OrbChat`：提问 / 回复 / session_id / 可选打开 Web 轨迹
- [x] 3.2 勾选 tasks；同步总体规划 M4 / R2 相关项
