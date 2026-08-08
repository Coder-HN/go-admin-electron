// Electron Forge：打包 / 生成 Windows 安装程序（Squirrel）。参见 https://www.electronjs.org/zh/docs/latest/tutorial/打包教程
const { execSync } = require('node:child_process')
const { displayName, packageDescription, installerTitle } = require('./config/product-brand.json')
const { formatInstallerSetupExe } = require('./config/installer-setup-exe.cjs')
const pkg = require('./package.json')

// Authenticode 代码签名（可选）：
// 设置 WINDOWS_CERT_PFX（pfx 绝对路径）+ WINDOWS_CERT_PASSWORD 后，Squirrel 会对 Setup.exe / nupkg 签名；
// 未设置时跳过签名（仍可打包，SmartScreen 会提示「未知发布者」）。详见 documents/ai-win_documents/客户端CODE_SIGNING_AND_UPDATES.md
let squirrelCertConfig = {}
if (process.env.WINDOWS_CERT_PFX) {
  if (!process.env.WINDOWS_CERT_PASSWORD) {
    console.warn(
      '[forge] 已设置 WINDOWS_CERT_PFX 但未设置 WINDOWS_CERT_PASSWORD，Squirrel 签名可能失败',
    )
  }
  squirrelCertConfig = {
    certificateFile: process.env.WINDOWS_CERT_PFX,
    certificatePassword: process.env.WINDOWS_CERT_PASSWORD,
  }
}

module.exports = {
  packagerConfig: {
    asar: true,
    // 避免将 *.test.ts / vitest 配置打进依赖树（否则会报 Failed to locate module "vitest"）
    ignore: [
      /^\/\.vscode/,
      /^\/\.git/,
      /^\/out$/,
      /^\/coverage$/,
      /vitest\.config\.[cm]?[jt]s$/,
      /\.test\.[cm]?[jt]sx?$/,
    ],
    // 与 maker-squirrel.config.exe 一致
    executableName: 'ai-win',
    // 路径不含后缀；Windows 使用 assets/tray.ico
    icon: 'assets/tray',
  },
  rebuildConfig: {},
  makers: [
    {
      name: '@electron-forge/maker-squirrel',
      config: {
        // NuGet 包名：Squirrel 不建议含连字符
        name: 'ai_win',
        authors: 'ai-win',
        title: installerTitle || displayName,
        description: packageDescription,
        exe: 'ai-win.exe',
        setupExe: formatInstallerSetupExe(pkg.version),
        setupIcon: 'assets/tray.ico',
        noMsi: true,
        // 注意：Squirrel 为无提示安装，固定装到 %LocalAppData%\ai_win，无法显示安装路径选择界面。
        // 桌面/开始菜单快捷方式由主进程 electron-squirrel-startup 在安装事件中创建，非本 config 字段。
        ...squirrelCertConfig,
      },
    },
    {
      name: '@electron-forge/maker-zip',
      platforms: ['darwin', 'linux'],
    },
  ],
  plugins: [
    {
      name: '@electron-forge/plugin-auto-unpack-natives',
      config: {},
    },
  ],
  hooks: {
    prePackage: async () => {
      execSync('npm run build', { stdio: 'inherit', cwd: __dirname })
    },
  },
}
