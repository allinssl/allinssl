import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useController } from '@components/FlowChart/useController'
import type { FlowNode } from '@components/FlowChart/types'

const { node, flowData, workflowType, addNewWorkflow, updateWorkflowData, useRoute, push, replace } = vi.hoisted(() => {
	const node: FlowNode = {
		id: '42',
		name: '测试工作流',
		childNode: { type: 'start', name: '开始', config: { exec_type: 'manual' } },
	}
	return {
		node, flowData: { value: node }, workflowType: { value: 'quick' },
		addNewWorkflow: vi.fn(), updateWorkflowData: vi.fn(), useRoute: vi.fn(), push: vi.fn(), replace: vi.fn(),
	}
})

vi.mock('vue-router', () => ({ useRoute, useRouter: () => ({ push, replace }) }))
vi.mock('@components/FlowChart/useStore', () => ({
	useStore: () => ({
		flowData, selectedNodeId: { value: null }, isRefreshNode: { value: null },
		clearExcludeNodeSelectList: vi.fn(),
		initFlowData: () => {
			flowData.value = {
				...node,
				childNode: {
					...node.childNode,
					config: { exec_type: 'auto', type: 'day', hour: 1, minute: 0 },
					childNode: { type: 'apply', name: '申请证书' },
				},
			}
		},
	}),
}))
vi.mock('@autoDeploy/children/workflowView/useStore', () => ({
	useStore: () => ({
		workflowData: { value: { active: '1' } }, workflowType, resetWorkflowData: vi.fn(), addNewWorkflow, updateWorkflowData,
	}),
}))
vi.mock('@components/FlowChart/lib/verify', () => ({
	useNodeValidator: () => ({ validator: { validateAll: () => ({ valid: true, results: {} }) } }),
}))
vi.mock('@baota/naive-ui/hooks', () => ({ useMessage: () => ({ error: vi.fn() }) }))
vi.mock('@baota/hooks/error', () => ({ useError: () => ({ handleError: (error: unknown) => { throw error } }) }))
vi.mock('@locales/index', () => ({ $t: (key: string) => key }))

beforeEach(() => {
	vi.clearAllMocks()
	flowData.value = node
	workflowType.value = 'quick'
})

describe('保存工作流', () => {
	it.each([
		{ action: '新增', isEdit: false, save: addNewWorkflow, other: updateWorkflowData },
		{ action: '编辑', isEdit: true, save: updateWorkflowData, other: addNewWorkflow },
	])('$action时阻止重复提交，失败留在编辑器，重试成功后才返回列表', async ({ isEdit, save, other }) => {
		useRoute.mockReturnValue({ path: '/auto-deploy/workflow-view', query: isEdit ? { isEdit: '1' } : {} })
		const { handleSaveConfig, saving } = useController({ isEdit, type: 'quick', node })

		let finish!: (success: boolean) => void
		save.mockReturnValueOnce(new Promise<boolean>((resolve) => { finish = resolve }))
		const first = handleSaveConfig()
		const duplicate = handleSaveConfig()
		expect(saving.value).toBe(true)
		expect(save).toHaveBeenCalledTimes(1)
		if (isEdit) expect(save).toHaveBeenCalledWith(expect.objectContaining({ id: node.id }))
		expect(push).not.toHaveBeenCalled()

		finish(false)
		await Promise.all([first, duplicate])
		expect(saving.value).toBe(false)
		expect(save).toHaveBeenCalledTimes(1)
		expect(push).not.toHaveBeenCalled()

		save.mockReturnValueOnce(new Promise<boolean>((resolve) => { finish = resolve }))
		const retry = handleSaveConfig()
		expect(save).toHaveBeenCalledTimes(2)
		expect(other).not.toHaveBeenCalled()
		expect(push).not.toHaveBeenCalled()
		finish(true)
		await retry
		expect(saving.value).toBe(false)
		expect(push).toHaveBeenCalledTimes(1)
		expect(push).toHaveBeenCalledWith('/auto-deploy')
	})

	it('保存过程中已转到其他页面，成功后不再跳回工作流列表', async () => {
		const route = { path: '/auto-deploy/workflow-view', query: {} }
		useRoute.mockReturnValue(route)
		addNewWorkflow.mockResolvedValueOnce(true)
		const { handleSaveConfig } = useController({ isEdit: false, type: 'quick', node })
		const pending = handleSaveConfig()
		route.path = '/home'
		await pending
		expect(addNewWorkflow).toHaveBeenCalledTimes(1)
		expect(push).not.toHaveBeenCalled()
	})
})

describe('工作流模板', () => {
	it.each(['quick', 'advanced'])('从 %s 新建，切换时保留各自步骤，共享开始节点并按显示时间保存', async type => {
		useRoute.mockReturnValue({ path: '/auto-deploy/workflow-view', query: { type } })
		const { initData, isCreating, switchTemplate, handleSaveConfig } = useController({ isEdit: false, type: 'quick', node })
		initData()
		expect(isCreating).toBe(true)
		expect(workflowType.value).toBe(type)
		const start = flowData.value.childNode
		expect(start.childNode?.type).toBe(type === 'quick' ? 'apply' : undefined)

		switchTemplate('advanced')
		expect(start.childNode).toBeNull()
		start.childNode = { type: 'upload', name: '上传' }
		start.config = { exec_type: 'auto', type: 'day', hour: 1, minute: 0 }
		switchTemplate('quick')
		expect(start.childNode?.type).toBe('apply')
		switchTemplate('advanced')
		expect(replace).toHaveBeenLastCalledWith({ query: { type: 'advanced' } })
		expect(flowData.value.childNode).toBe(start)
		expect(start.childNode?.type).toBe('upload')

		addNewWorkflow.mockResolvedValueOnce(true)
		await handleSaveConfig()
		expect(addNewWorkflow).toHaveBeenCalledWith(expect.objectContaining({
			content: JSON.stringify(start), exec_type: 'auto', exec_time: JSON.stringify({ type: 'day', hour: 1, minute: 0 }),
		}))
	})

	it('编辑时不允许切换模板', () => {
		useRoute.mockReturnValue({ path: '/auto-deploy/workflow-view', query: { isEdit: '1' } })
		const { isCreating, switchTemplate } = useController({ isEdit: true, type: 'quick', node })
		expect(isCreating).toBe(false)
		switchTemplate('advanced')
		expect(replace).not.toHaveBeenCalled()
		expect(workflowType.value).toBe('quick')
	})
})
