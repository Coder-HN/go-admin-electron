# 微光桌面端（客户端框架）

Electron 客户端壳：登录窗、主窗口、悬浮球、工作台占位。认证对接同级 [go-admin-master](../go-admin-master)（Ticket SSO + `getinfo`）。话术分析 / 会议助手业务已移除，便于后续挂载新能力。

## 环境要求

- Node.js 18+（推荐 20+）
- 本地联调需启动 `go-admin-master`（默认 `:8000`）
- Windows 上打包安装程序

## 日常开发

```bash
npm install
npm run dev      # 开发模式，自动打开应用并热更新
npm test         # 运行单元测试
```

联调登录（另开终端）：

```bat
cd /d E:\Edesktop\workplace\my-agent-project\go-admin-master
go run . server -c config/settings.yml
```

桌面端默认 `config/default.ts` 的 `ENV=local`，`BASE_URL=http://localhost:8000`。登录流程：创建 ticket → 系统浏览器打开授权页 → 轮询拿到 JWT → `getinfo`。

本地以生产方式启动（会先编译）：

```bash
npm run start
```

## 打包与发版

| 命令 | 做什么 | 产物在哪 |
|------|--------|----------|
| `npm run build` | 编译代码 | `dist/` |
| `npm run make` | 打 Windows 安装包（NSIS） | `out/make/nsis/` |
| `npm run publish:release` | 一键发版：打包 + 整理上传目录 | `out/publish-staging/` |

**打安装包**（在 Windows 上执行）：

```bash
npm run make
```

## 目录速览

```
ai-win/
├── main/                    # Electron 主进程
│   ├── index.ts             # 启动入口：单实例、托盘、登录窗
│   ├── windows/             # 四类窗口：login / chat / orb / orb-workbench
│   ├── ipc/                 # auth / chat / orb / update / about（壳层通道）
│   ├── services/            # auth / app（无 crew/fengou/meeting/capture）
│   ├── tray.ts
│   └── utils/
│
├── renderer/                # 界面（React，Vite）
│   ├── login/               # Ticket 浏览器授权登录
│   ├── chat/                # 主窗口占位壳（ChatView / AgentsHub）
│   ├── layout/              # 侧栏、顶栏
│   ├── orb/                 # 悬浮球（萌宠、工作台/关闭菜单）
│   ├── orb-workbench/       # 工作台占位窗
│   └── components/          # 关于、更新提示等
│
├── preload/                 # login / chat / orb / orb-workbench 桥接
├── shared/                  # 纯类型与纯函数（@shared/*）；types / release
├── config/                  # default.ts：go-admin URL、窗口与 orbLayout、更新源
├── assets/
├── scripts/
└── openspec/                # 行为规格：auth / orb / release
```

**常见改动入口**

| 想改什么 | 看哪里 |
|----------|--------|
| go-admin 地址 / Ticket / getinfo | `config/default.ts` |
| 登录与会话 | `main/services/auth/`、`renderer/login/` |
| 主窗口壳 | `renderer/App.tsx`、`renderer/layout/`、`renderer/chat/ChatView.tsx` |
| 悬浮球 | `renderer/orb/`、`main/windows/orb.ts`、`config/default.ts`（`orbLayout`） |
| 自动更新 | `main/services/app/app-updater.ts` |
| IPC 类型契约 | `shared/types/ipc.ts`、`shared/types/orb-preload.ts` |

## OpenSpec

规格域：`auth` / `orb` / `release`。进行中变更见 `openspec/changes/`。

```text
/opsx:explore → /opsx:propose → /opsx:apply → /opsx:archive
```

终端：`openspec list` / `openspec show <change>` / `openspec validate <change>`。
