import type { ComputedRef, InjectionKey } from 'vue'

export const settingsSections = [
	{ key: 'general', title: '常用设置', icon: 'SettingOutlined' },
	{ key: 'notification', title: '告警通知', icon: 'BellOutlined' },
	{ key: 'about', title: '关于我们', icon: 'InfoCircleOutlined' },
] as const

export type SettingsTab = typeof settingsSections[number]['key'] | 'plugins'

// 内置布局提供当前页签，模块接管导航且未分组时继续展示完整设置页。
export const settingsTabKey: InjectionKey<ComputedRef<SettingsTab | undefined>> = Symbol('settingsTab')
