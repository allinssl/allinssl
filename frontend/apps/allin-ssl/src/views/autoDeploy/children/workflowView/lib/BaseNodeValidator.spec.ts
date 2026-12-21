// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { createApp, h, nextTick, ref } from 'vue'
import { useNodeValidator } from '@components/FlowChart/lib/verify'
import BaseNode from './BaseNodeValidator'

vi.mock('@components/FlowChart/useStore', () => ({ useStore: () => ({ isRefreshNode: ref(null) }) }))
vi.mock('@baota/naive-ui/theme', () => ({ useThemeCssVar: () => ref('') }))

it('切换模板后立即校验当前节点，保留同 ID 的新开始节点并移除旧节点', async () => {
	const quick = ref(true)
	const { validator } = useNodeValidator()
	const node = (id: string, value: string) => h(BaseNode, {
		node: { id, config: { value } },
		rules: { value: { required: true } },
		renderContent: () => '',
	})
	const app = createApp(() => h('div', { key: quick.value ? 'quick' : 'advanced' }, quick.value
		? [node('start-1', 'auto'), node('apply-1', '')]
		: [node('start-1', 'manual')]))
	app.provide('switchableWorkflow', true)
	app.mount(document.createElement('div'))
	try {
		expect(validator.validateAll().valid).toBe(false)
		quick.value = false
		await nextTick()
		expect(validator.validateAll().valid).toBe(true)
		expect(validator.getValue('start-1', 'value')).toBe('manual')
		quick.value = true
		await nextTick()
		expect(validator.validateAll().valid).toBe(false)
		expect(validator.getValue('start-1', 'value')).toBe('auto')
	} finally {
		app.unmount()
	}
	expect(validator.validateAll().results).toEqual({})
})
