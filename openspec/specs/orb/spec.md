# orb

## Purpose

悬浮球窗口、萌宠与扇形菜单、工作台显隐与定位（客户端壳，不含话术分析）。

代码入口：`main/windows/orb.ts`、`main/windows/orb-workbench.ts`、`main/services/app/orb-hover-tracker.ts`、`main/ipc/orb.ipc.ts`、`renderer/orb/`、`config/default.ts`（`orbLayout`）

## Requirements

### Requirement: 悬浮球窗口
悬浮球 SHALL 为无边框、透明、置顶、不进任务栏的窗口，尺寸由 `orbLayout` 决定，初始位于主显示器工作区右侧垂直居中。

#### Scenario: 登录后出现悬浮球
- **GIVEN** 用户已完成登录并进入主壳
- **WHEN** 主壳打开悬浮球
- **THEN** 悬浮球在主显示器上可见，并使用配置的舞台尺寸

### Requirement: 萌宠悬停菜单
悬浮球 SHALL 仅在萌宠命中区（以及展开后的扇形菜单）接收鼠标；悬停萌宠 SHALL 展开含「工作台」「关闭」的扇形菜单（MUST NOT 再提供「截图提问」等话术分析入口）；指针离开萌宠与菜单 SHALL 收起菜单。

#### Scenario: 悬停展开菜单
- **GIVEN** 悬浮球可见
- **WHEN** 光标进入萌宠命中区
- **THEN** 扇形菜单展开（仅壳相关项），并向悬浮球渲染进程通知悬停已展开

### Requirement: 萌宠点击与拖拽
未拖拽时点击萌宠 SHALL 切换工作台显隐；拖拽超过阈值 SHALL 移动悬浮球窗口，并在松开时限制在显示器范围内。

#### Scenario: 点击切换工作台
- **GIVEN** 扇形菜单可能处于展开状态
- **WHEN** 用户点击萌宠且未拖拽
- **THEN** 工作台在球旁显示或聚焦，且扇形菜单收起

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

### Requirement: 悬浮球显隐
通过关闭菜单项或 hide IPC 隐藏悬浮球时，SHALL 同时隐藏悬浮球与工作台。托盘或侧栏切换 SHALL 仅显示/隐藏悬浮球窗口，并同步更新托盘文案。

#### Scenario: 从关闭动作隐藏
- **GIVEN** 悬浮球可见
- **WHEN** 用户选择关闭子动作或触发 hide
- **THEN** 悬浮球与工作台均隐藏，并向托盘与主窗口更新可见性状态
