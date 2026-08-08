import { PRODUCT_BRAND } from '@config/brand'

/** 左侧栏配置 */

export interface NavItem {
  id: string
  label: string
  icon: string
  subtitle?: string
}

export interface NavGroup {
  key: string
  /** 无 title 的分组不可折叠（如顶部入口） */
  title?: string
  /** 折叠分组标题左侧图标（与 NavItem.icon 相同惯例：几何符号/emoji 单字） */
  sectionIcon?: string
  collapsible?: boolean
  items: NavItem[]
}

export function getSidebarGroups(): NavGroup[] {
  return [
    {
      key: 'agents-entry',
      items: [{ id: 'agents-hub', label: '首页', icon: '🏠' }],
    },
  ]
}

/** 侧栏「首页」一项：在首页时高亮 */
export function isAgentsSectionActive(navId: string): boolean {
  return navId === 'agents-hub'
}

export interface ChatShellMeta {
  title: string
  subtitle?: string
  inputPlaceholder?: string
  breadcrumbIcon?: string
}

const CHAT_META: Record<string, ChatShellMeta> = {
  'agents-hub': {
    title: '首页',
    subtitle: '客户端框架',
  },
}

export function getBreadcrumbIconForNavId(id: string): string {
  if (id === 'agents-hub') return '🏠'
  return '◆'
}

export function getChatShellForNavId(id: string): ChatShellMeta {
  const breadcrumbIcon = getBreadcrumbIconForNavId(id)
  const hit = CHAT_META[id]
  if (!hit) {
    return {
      title: PRODUCT_BRAND.displayName,
      subtitle: '暂无业务模块',
      breadcrumbIcon,
    }
  }
  return { ...hit, breadcrumbIcon }
}
