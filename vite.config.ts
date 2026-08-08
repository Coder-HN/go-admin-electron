import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import electron from 'vite-plugin-electron'
import renderer from 'vite-plugin-electron-renderer'
import { readFileSync } from 'node:fs'
import { resolve } from 'path'
import { resolvePublishedAtForVersion } from './shared/release/release-build-meta'

function readAppBuildInfo(): { version: string; publishedAt: string } {
  const pkg = JSON.parse(
    readFileSync(resolve(__dirname, 'package.json'), 'utf8'),
  ) as { version?: string }
  const version = pkg.version ?? '0.0.0'
  const publishedAt =
    resolvePublishedAtForVersion(version, resolve(__dirname, 'config', 'release-build.meta.json')) ??
    new Date().toISOString()
  return { version, publishedAt }
}

const appBuildInfo = readAppBuildInfo()

const pathAliases = {
  '@shared': resolve(__dirname, 'shared'),
  '@config': resolve(__dirname, 'config'),
}

export default defineConfig({
  define: {
    __APP_BUILD_INFO__: JSON.stringify(appBuildInfo),
  },
  root: resolve(__dirname, 'renderer'),
  // 将 assets/ 作为静态资源根，开发态 /tray.ico 可作页面 favicon，避免 Vite 默认图标覆盖任务栏
  publicDir: resolve(__dirname, 'assets'),
  plugins: [
    react(),
    electron([
      {
        entry: resolve(__dirname, 'main/index.ts'),
        onstart(args) {
          args.startup()
        },
        vite: {
          define: {
            __APP_BUILD_INFO__: JSON.stringify(appBuildInfo),
          },
          resolve: {
            alias: pathAliases,
          },
          build: {
            outDir: resolve(__dirname, 'dist/main'),
            rollupOptions: {
              external: ['electron', 'electron-updater'],
            },
          },
        },
      },
      {
        entry: resolve(__dirname, 'preload/chat.ts'),
        onstart(args) {
          args.reload()
        },
        vite: {
          resolve: {
            alias: pathAliases,
          },
          build: {
            outDir: resolve(__dirname, 'dist/preload'),
            rollupOptions: {
              external: ['electron'],
            },
          },
        },
      },
      {
        entry: resolve(__dirname, 'preload/orb.ts'),
        onstart(args) {
          args.reload()
        },
        vite: {
          resolve: {
            alias: pathAliases,
          },
          build: {
            outDir: resolve(__dirname, 'dist/preload'),
            rollupOptions: {
              external: ['electron'],
            },
          },
        },
      },
      {
        entry: resolve(__dirname, 'preload/orb-workbench.ts'),
        onstart(args) {
          args.reload()
        },
        vite: {
          resolve: {
            alias: pathAliases,
          },
          build: {
            outDir: resolve(__dirname, 'dist/preload'),
            rollupOptions: {
              external: ['electron'],
            },
          },
        },
      },
      {
        entry: resolve(__dirname, 'preload/login.ts'),
        onstart(args) {
          args.reload()
        },
        vite: {
          resolve: {
            alias: pathAliases,
          },
          build: {
            outDir: resolve(__dirname, 'dist/preload'),
            rollupOptions: {
              external: ['electron'],
            },
          },
        },
      },
    ]),
    renderer(),
  ],
  resolve: {
    alias: {
      ...pathAliases,
      '@assets': resolve(__dirname, 'assets'),
    },
  },
  build: {
    target: 'es2022',
    outDir: resolve(__dirname, 'dist'),
    // false: main/preload also write under dist/; full clean runs in scripts/clean-dist.cjs before build
    emptyOutDir: false,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'renderer/index.html'),
        orb: resolve(__dirname, 'renderer/orb.html'),
        orbWorkbench: resolve(__dirname, 'renderer/orb-workbench.html'),
        login: resolve(__dirname, 'renderer/login.html'),
      },
    },
  },
})
