#!/usr/bin/env node
/**
 * NSIS 打包入口：Windows 控制台切 UTF-8，避免中文日志乱码。
 */
const { execSync } = require('node:child_process')
const { resolve } = require('node:path')

const ROOT = resolve(__dirname, '..')

if (process.platform === 'win32') {
  try {
    execSync('chcp 65001 >nul', { stdio: 'ignore', shell: true })
  } catch {
    // ignore
  }
}

const electronBuilder = require.resolve('electron-builder/cli')
execSync(`node "${electronBuilder}" --win nsis --config electron-builder.yml`, {
  stdio: 'inherit',
  cwd: ROOT,
  env: {
    ...process.env,
    CSC_IDENTITY_AUTO_DISCOVERY: process.env.CSC_IDENTITY_AUTO_DISCOVERY ?? 'false',
  },
  shell: true,
})
