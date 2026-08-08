/**
 * 产品品牌（名称、Logo 路径）。替换 `product-brand.json` 后重新构建/重启即可全局生效。
 */
import productBrand from './product-brand.json'

export const PRODUCT_BRAND = productBrand

export type ProductBrand = typeof productBrand

/** 渲染进程设置页面标题 */
export function setBrandDocumentTitle(
  variant: 'main' | 'orb' | 'workbench' | 'login' = 'main',
): void {
  if (typeof document === 'undefined') return
  const title =
    variant === 'workbench'
      ? PRODUCT_BRAND.workbenchWindowTitle
      : variant === 'login'
        ? PRODUCT_BRAND.displayName
        : PRODUCT_BRAND.displayName
  document.title = title
}
