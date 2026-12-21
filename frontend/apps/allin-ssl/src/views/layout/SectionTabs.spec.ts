// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, shallowRef, type App } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { darkTheme, lightTheme, NConfigProvider, type MenuOption } from 'naive-ui'
import { SectionTabs, useSections } from './SectionTabs'

const overridden = vi.hoisted(() => new Set<string>())
vi.mock('@/modules', () => ({ hasModuleNavigationOverride: (keys: string[]) => keys.some(key => overridden.has(key)) }))
vi.mock('@locales/index', () => ({ $t: () => '设置' }))

let app: App
afterEach(() => {
	app.unmount()
	overridden.clear()
	document.body.replaceChildren()
})

async function setup(path: string) {
	const theme = shallowRef(lightTheme)
	const items = shallowRef<MenuOption[]>([
		{ key: 'home' },
		{ key: 'privateCa', children: [{ key: 'privateCaManage' }, { key: 'privateCaCert' }] },
		{ key: 'plugins' }, { key: 'settings' },
	])
	const router = createRouter({
		history: createMemoryHistory(),
		routes: Object.entries({
			home: '/home', settings: '/settings', plugins: '/plugins',
			privateCaManage: '/private-ca-manage', privateCaCert: '/private-ca-cert',
		}).map(([name, path]) => ({ name, path, component: { render: () => null } })),
	})
	await router.push(path)
	let state!: ReturnType<typeof useSections>
	app = createApp(defineComponent({
		setup() {
			state = useSections(items)
			return () => h(NConfigProvider, { abstract: true, theme: theme.value }, () =>
				state.section.value && h(SectionTabs, { section: state.section.value }))
		},
	}))
	app.use(router)
	app.mount(document.body.appendChild(document.createElement('div')))
	const links = () => Array.from(document.querySelectorAll('nav a'), link => link.getAttribute('href'))
	return { ...state, router, items, theme, links }
}

it('设置按链接选中页签，保留通知入口及插件原地址', async () => {
	const { menu, section, settingsPage, router, links } = await setup('/settings?tab=notification')
	expect(menu.value.map(item => item.key)).toEqual(['home', 'privateCaManage', 'settings'])
	expect(section.value?.active).toBe('notification')
	expect(links()).toEqual(['/settings', '/settings?tab=notification', '/plugins', '/settings?tab=about'])
	await router.push('/plugins')
	expect(section.value).toMatchObject({ menu: 'settings', active: 'plugins' })
	expect(settingsPage.value).toBe('plugins')
	router.back()
	await vi.waitFor(() => expect(section.value?.active).toBe('notification'))
	expect(settingsPage.value).toBe('settings')
	await router.push('/settings?tab=unknown')
	expect(section.value?.active).toBe('general')
	await router.push('/home')
	expect(section.value).toBeUndefined()
	expect(settingsPage.value).toBeUndefined()
})

it('私有 CA 只保留一个入口，切换主题保留页签且不修改原菜单', async () => {
	const { menu, section, items, theme, router, links } = await setup('/private-ca-cert')
	expect(menu.value[1]?.children).toBeUndefined()
	expect(section.value).toMatchObject({ menu: 'privateCaManage', active: 'privateCaCert' })
	expect(links()).toEqual(['/private-ca-manage', '/private-ca-cert'])
	const nav = document.querySelector('nav')
	theme.value = darkTheme
	await nextTick()
	expect(document.querySelector('nav')).toBe(nav)
	expect(links()).toEqual(['/private-ca-manage', '/private-ca-cert'])
	expect(section.value?.active).toBe('privateCaCert')
	await router.push('/private-ca-manage')
	expect(section.value?.active).toBe('privateCaManage')
	expect(items.value[1]?.children).toHaveLength(2)
	expect(items.value[2]?.key).toBe('plugins')
})

it('插件接管某组导航时不重建该组，另一组仍正常使用页签', async () => {
	overridden.add('privateCaCert')
	const { menu, section, router } = await setup('/private-ca-manage')
	expect(menu.value[1]?.children).toHaveLength(2)
	expect(section.value).toBeUndefined()
	await router.push('/plugins')
	expect(section.value?.menu).toBe('settings')
})

it('插件接管设置组时保留原菜单和路由，不启用分组缓存', async () => {
	overridden.add('plugins')
	const { menu, section, settingsPage, router } = await setup('/settings?tab=notification')
	expect(menu.value.map(item => item.key)).toEqual(['home', 'privateCaManage', 'plugins', 'settings'])
	expect(section.value).toBeUndefined()
	expect(settingsPage.value).toBeUndefined()
	await router.push('/plugins')
	expect(section.value).toBeUndefined()
	expect(settingsPage.value).toBeUndefined()
})
