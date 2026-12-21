// @vitest-environment jsdom
import { createApp, nextTick } from 'vue'
import { expect, it, vi } from 'vitest'
import { useDiscreteTheme, useTheme } from '@baota/naive-ui/theme'
import ThemeSwitch from './ThemeSwitch'

it('首次使用默认浅色，只有选择跟随系统时才响应系统变化，并同步独立弹窗', async () => {
	const media = Object.assign(new EventTarget(), { matches: true, media: '(prefers-color-scheme: dark)' })
	vi.stubGlobal('matchMedia', () => media)
	const root = document.body.appendChild(document.createElement('div'))
	const app = createApp(ThemeSwitch)
	const changeSystem = async (dark: boolean) => {
		media.matches = dark
		media.dispatchEvent(Object.assign(new Event('change'), { matches: dark }))
		await nextTick()
	}
	try {
		app.mount(root)
		const { themeActive, themePreference } = useTheme()
		const discrete = useDiscreteTheme()
		const controls = root.querySelectorAll<HTMLInputElement>('input[type="radio"]')
		expect(Array.from(controls, input => input.value)).toEqual(['defaultLight', 'defaultDark', 'system'])
		expect(controls[0]?.checked).toBe(true)
		expect(themeActive.value).toBe('defaultLight')
		controls[2]!.click()
		await nextTick()
		expect(themePreference.value).toBe('system')
		expect(themeActive.value).toBe('defaultDark')
		expect(discrete.value.theme?.name).toBe('dark')
		await changeSystem(false)
		expect(themeActive.value).toBe('defaultLight')
		expect(discrete.value.theme?.name).toBe('light')
		expect(controls[2]?.checked).toBe(true)
		expect(localStorage.getItem('theme-active')).toBe('system')

		controls[1]!.click()
		await changeSystem(true)
		await changeSystem(false)
		expect(themePreference.value).toBe('defaultDark')
		expect(document.documentElement.classList.contains('defaultDark')).toBe(true)
		controls[0]!.click()
		await changeSystem(true)
		expect(themeActive.value).toBe('defaultLight')
		expect(localStorage.getItem('theme-active')).toBe('defaultLight')
	} finally {
		app.unmount()
		root.remove()
		localStorage.removeItem('theme-active')
		document.documentElement.classList.remove('defaultDark', 'defaultLight')
		vi.unstubAllGlobals()
	}
})
