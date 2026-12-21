import { computed, ref, shallowRef, effectScope, onScopeDispose, watch } from 'vue'
import { createGlobalState, useLocalStorage, usePreferredDark } from '@vueuse/core'
import { darkTheme, lightTheme, useThemeVars } from 'naive-ui'
import themes from './model'

import type { ThemeName, ThemeItemProps, ThemeTemplate } from './types'

// 主应用和独立创建的弹窗、消息等共用项目主题。未注册时仍使用包内预设。
type ProjectThemes = Partial<Record<ThemeName, ThemeTemplate['themeOverrides']>>
const projectThemes = shallowRef<ProjectThemes>({})

export function setProjectThemes(themes: ProjectThemes) {
	projectThemes.value = themes
}

// 驼峰命名转中划线命名的缓存
const camelToKebabCache = new Map<string, string>()

/**
 * @description 驼峰命名转中划线命名
 * @param {string} str 输入的驼峰字符串
 * @returns {string} 转换后的中划线字符串
 */
const camelToKebabCase = (str: string): string => {
	if (camelToKebabCache.has(str)) {
		return camelToKebabCache.get(str)!
	}
	// 修改正则表达式，支持在字母与数字之间添加中划线
	const result = str
		.replace(/([a-z])([A-Z0-9])/g, '$1-$2')
		.replace(/([0-9])([a-zA-Z])/g, '$1-$2')
		.toLowerCase()
	camelToKebabCache.set(str, result)
	return result
}

/**
 * @description 主题组合函数
 * @param {ThemeName} name 初始主题名称
 * @returns 主题状态和方法
 */
export const useTheme = createGlobalState((name?: ThemeName) => {
	// 所有页面和独立弹窗共用同一份偏好与系统监听。沿用原存储键，兼容既有手动选择。
	const stored = useLocalStorage<ThemeName>('theme-active', name || 'defaultLight')
	const prefersDark = usePreferredDark()
	const themePreference = computed({
		get: () => stored.value === 'system' || Object.prototype.hasOwnProperty.call(themes, stored.value) ? stored.value : 'defaultLight',
		set: (value: ThemeName) => { stored.value = value },
	})
	// 系统切换仅改变生效的配色，保留用户选择的「跟随系统」。
	const themeActive = computed({
		get: () => themePreference.value === 'system'
			? (prefersDark.value ? 'defaultDark' : 'defaultLight')
			: themePreference.value,
		set: (value: ThemeName) => { themePreference.value = value },
	})
	const themeActiveOverrides = shallowRef<ThemeTemplate | null>(null)
	const isDark = computed(() => themes[themeActive.value]?.type === 'dark')
	const theme = computed(() => isDark.value ? darkTheme : lightTheme)

	// 主题继承修改
	const themeOverrides = computed(() => {
		const preset = themeActiveOverrides.value
		const base = preset?.name === themeActive.value ? preset.themeOverrides : undefined
		const project = projectThemes.value[themeActive.value]
		if (!project) return base || {}
		return { ...base, ...project, common: { ...base?.common, ...project.common } }
	})

	// 预设配置
	const presetsOverrides = computed(() => {
		// 如果没有激活的主题，则返回空对象
		if (!themeActiveOverrides.value) return {}
		return themeActiveOverrides.value || {}
	})

	/**
	 * @description 切换暗黑模式
	 * @param {boolean} hasAnimation 是否有动画
	 */
	const cutDarkMode = (hasAnimation: boolean = false, e?: MouseEvent) => {
		// 检查当前主题是否存在暗黑模式
		// isDark.value = !isDark.value
		
		// 根据当前主题类型切换
		const currentTheme = themes[themeActive.value]
		const isCurrentlyDark = currentTheme?.type === 'dark'
		
		if (hasAnimation) {
			// 如果有动画，则执行切换暗黑模式动画
			cutDarkModeAnimation(e ? { clientX: e.clientX, clientY: e.clientY } : undefined)
		} else {
			// 切换到相反的主题
			themeActive.value = isCurrentlyDark ? 'defaultLight' : 'defaultDark'
		}
		// 更新主题名称
	}

	/**
	 * @description 切换暗色模式动画
	 */
	const cutDarkModeAnimation = (event?: { clientY: number; clientX: number }) => {
		const root = document.documentElement
		// 先移除现有动画类
		root.classList.remove('animate-to-light', 'animate-to-dark')

		// 根据当前主题类型判断
		const currentTheme = themes[themeActive.value]
		const isCurrentlyDark = currentTheme?.type === 'dark'
		
		// 添加相应的动画类
		root.classList.add(isCurrentlyDark ? 'animate-to-light' : 'animate-to-dark')

		// 切换主题
		themeActive.value = isCurrentlyDark ? 'defaultLight' : 'defaultDark'
		setTimeout(() => {
			// 先移除现有动画类
			root.classList.remove('animate-to-light', 'animate-to-dark')
		}, 500)
	}

	/**
	 * @description 动态加载CSS内容
	 * @param {string} cssContent CSS内容
	 * @param {string} id 样式标签ID
	 */
	const loadDynamicCss = (cssContent: string, id: string) => {
		// 检查是否已存在相同ID的样式标签
		let styleElement = document.getElementById(id) as HTMLStyleElement

		if (!styleElement) {
			// 如果不存在，创建新的style标签
			styleElement = document.createElement('style')
			styleElement.id = id
			document.head.appendChild(styleElement)
		}

		// 更新样式内容
		styleElement.textContent = cssContent
	}

	/**
	 * @description 加载主题样式
	 * @param {string} themeName 主题名称
	 */
	const loadThemeStyles = async (themeName: string) => {
		// 根据主题名称加载对应的样式文件
		try {
			// 从主题配置中获取样式路径
			const themeItem = themes[themeName]
			if (!themeItem) return
			// 加载主题样式
			const themeConfig = await themeItem.import()
			const themeStyles = await themeItem.styleContent() // 获取主题样式内容
			// 加载新样式
			if (themeName !== themeActive.value) return
			if (themeStyles) {
				loadDynamicCss(themeStyles as string, 'theme-style')
			}
			// 更新激活的主题
			themeActiveOverrides.value = themeConfig
		} catch (error) {
			console.error(`加载主题失败 ${themeName}:`, error)
		}
	}

	/**
	 * @description 获取主题列表
	 * @returns {ThemeItemProps[]} 主题列表
	 */
	const getThemeList = () => {
		const themeList: ThemeItemProps[] = []
		for (const key in themes) {
			themeList.push(themes[key])
		}
		return themeList
	}

	watch(themeActive, (active, previous) => {
		if (previous) document.documentElement.classList.remove(previous)
		document.documentElement.classList.add(active)
		loadThemeStyles(active)
	}, { immediate: true })

	return {
		// 状态
		theme,
		themeOverrides,
		presetsOverrides,
		isDark,
		themeActive,
		themePreference,
		// 方法
		getThemeList, // 获取主题列表
		cutDarkModeAnimation, // 切换暗黑模式动画
		cutDarkMode, // 切换暗黑模式
		loadThemeStyles, // 加载主题样式
		loadDynamicCss, // 动态加载CSS内容
	}
})

export const useDiscreteTheme = createGlobalState(() => {
	const { theme, themeOverrides } = useTheme()
	return computed(() => ({ theme: theme.value, themeOverrides: themeOverrides.value }))
})

/**
 * @description 主题样式提取
 * @param {string[]} options 主题变量
 * @returns {string} 生成的样式字符串
 */
export const useThemeCssVar = (options: string[]) => {
	const vars = useThemeVars()
	const stylesRef = ref('')
	const scope = effectScope()
	scope.run(() => {
		watch(
			vars,
			(newVal) => {
				// 使用数组收集样式，最后统一拼接
				const styles: string[] = []
				for (const key of options) {
					if (key in newVal) {
						const kebabKey = camelToKebabCase(key)
						styles.push(`--n-${kebabKey}: ${newVal[key as keyof typeof vars.value]};`)
					}
				}
				// 拼接样式字符串
				stylesRef.value = styles.join('\n')
			},
			{ immediate: true },
		)
		onScopeDispose(() => {
			scope.stop()
		})
	})
	return stylesRef
}
