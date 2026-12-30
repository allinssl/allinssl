// @vitest-environment jsdom
import { assert, expect, it, vi } from 'vitest'
import { createApp, h, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import Layout from './index'

vi.mock('@/api', () => ({ instance: {} }))
vi.mock('./useController', () => ({
	useController: () => ({ isCollapsed: ref(false), menuActive: ref(''), menuItems: ref([]) }),
}))
vi.mock('@baota/naive-ui/theme', () => ({
	useTheme: () => ({ isDark: ref(false) }),
	useThemeCssVar: () => ref({}),
}))

it('自动化部署与设置双向切换时显示页面，设置组内切换插件保留表单', async () => {
	const router = createRouter({
		history: createMemoryHistory(),
		routes: [
			{ path: '/auto-deploy', name: 'autoDeploy', component: { render: () => h('main', '部署列表') } },
			{ path: '/settings', name: 'settings', component: { render: () => h('input', { name: 'setting' }) } },
			{ path: '/plugins', name: 'plugins', component: { render: () => h('main', '插件列表') } },
		],
	})
	await router.push('/auto-deploy')
	const root = document.body.appendChild(document.createElement('div'))
	const app = createApp(Layout).use(router)
	app.mount(root)
	try {
		expect(root.querySelector('main')?.textContent).toBe('部署列表')
		await router.push('/settings')
		const input = root.querySelector<HTMLInputElement>('input[name=setting]')
		assert.isNotNull(input)
		input.value = '未提交的配置'
		await router.push('/plugins')
		expect(root.querySelector('main')?.textContent).toBe('插件列表')
		await router.push('/settings')
		expect(root.querySelector<HTMLInputElement>('input[name=setting]')?.value).toBe('未提交的配置')
		await router.push('/auto-deploy')
		expect(root.querySelector('main')?.textContent).toBe('部署列表')
		await router.push('/settings')
		expect(root.querySelector<HTMLInputElement>('input[name=setting]')?.value).toBe('')
		await router.push('/plugins')
		await router.push('/auto-deploy')
		expect(root.querySelector('main')?.textContent).toBe('部署列表')
	} finally {
		app.unmount()
		root.remove()
	}
})
