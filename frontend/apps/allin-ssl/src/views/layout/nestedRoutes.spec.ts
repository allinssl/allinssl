// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { createApp, h, ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { createRoutes } from '@/router/import'

const fetchList = vi.fn()
vi.mock('@/api', () => ({ instance: {} }))
vi.mock('@baota/naive-ui/hooks', () => ({ useMessage: () => ({}) }))
vi.mock('@baota/naive-ui/theme', () => ({ useThemeCssVar: () => ref({}) }))
vi.mock('@baota/hooks/error', () => ({ useError: () => ({}) }))
vi.mock('@layout/useStore', () => ({ useStore: () => ({ fetchNotifyProvider: vi.fn() }) }))
vi.mock('@components/BaseLayout', () => ({ default: () => h('main', '列表') }))
vi.mock('@autoDeploy/children/workflowView', () => ({ default: { render: () => h('main', '子页') } }))
vi.mock('@monitor/children/detail', () => ({ default: { render: () => h('main', '子页') } }))
vi.mock('@components/ListControls', () => ({
	useListTable: () => ({ fetch: fetchList }),
	useListSearch: () => ({}),
}))

const pinia = setActivePinia(createPinia())
await Promise.all([import('../autoDeploy'), import('../monitor')])

it.each([
	['/auto-deploy', 'workflow-view', 2],
	['/monitor', 'detail', 1],
] as const)('%s 末尾带斜杠时显示列表，进入子页后可以返回', async (path, child, requests) => {
	const { routes } = createRoutes()
	const router = createRouter({ history: createMemoryHistory(), routes })
	await router.push(path + '/')
	fetchList.mockClear()
	const root = document.createElement('div')
	const app = createApp(RouterView).use(pinia).use(router)
	app.mount(root)
	try {
		expect(root.textContent).toBe('列表')
		await router.push(path + '/' + child)
		expect(root.textContent).toBe('子页')
		await router.push(path + '/')
		expect(root.textContent).toBe('列表')
		expect(fetchList).toHaveBeenCalledTimes(requests)
	} finally {
		app.unmount()
	}
})
