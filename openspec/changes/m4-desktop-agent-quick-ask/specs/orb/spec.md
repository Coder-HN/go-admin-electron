## MODIFIED Requirements

### Requirement: 工作台联动
系统 SHALL 与悬浮球一并创建独立工作台窗口（初始隐藏）。显示时 SHALL 将其定位在球旁，收起扇形菜单，保持球在面板之上，并通知悬浮球渲染进程工作台可见性。工作台 MUST 提供经 go-admin `POST /api/v1/agent/chat` 的快捷提问（主进程携带调用方 JWT），MUST NOT 直连 mini-agent，MUST NOT 依赖已下线的话术分析流水线。

#### Scenario: 关闭工作台仅隐藏面板
- **GIVEN** 工作台可见
- **WHEN** 用户关闭工作台窗口（非为安装更新而退出）
- **THEN** 面板隐藏但不销毁悬浮球，悬浮球仍可见

#### Scenario: 工作台快捷提问走控制面
- **GIVEN** 用户已登录且工作台可见
- **WHEN** 用户在工作台发送非空消息
- **THEN** 主进程向 go-admin `POST /api/v1/agent/chat` 发请求并带 Bearer；成功时工作台展示 `reply` 与 `session_id`
