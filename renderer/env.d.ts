/// <reference types="vite/client" />

declare const __APP_BUILD_INFO__: import('@shared/release/app-build-info').AppBuildInfo.AppBuildInfo

declare module '*.module.css' {
  const classes: { readonly [key: string]: string }
  export default classes
}

declare module '*.png' {
  const src: string
  export default src
}

declare module '*.svg' {
  const src: string
  export default src
}

declare module '*.json' {
  const value: Record<string, unknown>
  export default value
}

interface Window {
  chatAPI: import('@shared/types/ipc').ChatAPI
  orbAPI: import('@shared/types/orb-preload').OrbPreloadAPI
  loginAPI: import('@shared/types/ipc').LoginAPI
}
