import { v4 as uuidv4 } from 'uuid'
import { useMessage } from '@baota/naive-ui/hooks'
import { $t } from '@locales/index'
import { useStore } from '@components/FlowChart/useStore'
import { useStore as useWorkflowViewStore } from '@autoDeploy/children/workflowView/useStore'
import { useNodeValidator } from '@components/FlowChart/lib/verify'
import { useError } from '@baota/hooks/error'

import type { BaseNodeData, FlowNodeProps, NodeNum, StartNodeConfig } from '@components/FlowChart/types'

const message = useMessage()
const {
	flowData,
	selectedNodeId,
	setflowZoom,
	setZoomValue,
	initFlowData,
	updateFlowData,
	setShowAddNodeSelect,
	addNode,
	getAddNodeSelect,
} = useStore()

const { workflowData, workflowType, addNewWorkflow, updateWorkflowData, resetWorkflowData } = useWorkflowViewStore()
const { handleError } = useError()

/**
 * 流程图控制器
 * 用于处理流程图的业务逻辑和用户交互
 * @param props 进入编辑器时的节点数据
 */
export const useController = (props: FlowNodeProps) => {
	// 使用store获取所有需要的方法和状态
	const router = useRouter()
	const route = useRoute()
	const saving = ref(false)
	const { isRefreshNode, clearExcludeNodeSelectList } = useStore()
	const isCreating = !props.isEdit && !route.query.isEdit

	// 两种模板共用开始节点，只缓存它后面的步骤。空的自定义流程没有后续节点。
	type Template = FlowNodeProps['type']
	const steps: Record<Template, BaseNodeData['childNode']> = { quick: null, advanced: null }
	const switchTemplate = (type: Template) => {
		if (!isCreating || type === workflowType.value) return
		const start = flowData.value.childNode
		steps[workflowType.value] = start.childNode
		start.childNode = steps[type]
		selectedNodeId.value = null
		isRefreshNode.value = null
		clearExcludeNodeSelectList()
		workflowType.value = type
		router.replace({ query: { ...route.query, type } })
	}

	/** 校验并保存工作流，失败时保留当前编辑内容。 */
	const handleSaveConfig = async () => {
		if (saving.value) return
		const { validator } = useNodeValidator()
		const res = validator.validateAll()
		try {
			if (res.valid && flowData.value.name) {
				saving.value = true
				const editorPath = route.path
				const { active } = workflowData.value
				const { id, name, childNode } = flowData.value
				const { exec_type, ...exec_time } = childNode.config as unknown as StartNodeConfig
				const param = {
					name,
					active,
					content: JSON.stringify(childNode, (_key, value) => {
						if (value?.type !== 'upload' || !value.config?.cert_id) return value
						const { cert, key, ...config } = value.config
						return { ...value, config }
					}),
					exec_type,
					exec_time: JSON.stringify(exec_time || {}),
				}
				// 返回列表会立即触发查询，必须等后端确认写入后再跳转。
				const saved = route.query.isEdit
					? await updateWorkflowData({ id, ...param })
					: await addNewWorkflow(param)
				if (saved && route.path === editorPath) await router.push('/auto-deploy')
				return
			} else if (!flowData.value.name) {
				message.error('保存失败，请输入工作流名称')
			}
			for (const key in res.results) {
				if (res.results.hasOwnProperty(key)) {
					const result = res.results[key] as { valid: boolean; message: string }
					if (!result.valid) {
						message.error(result.message)
						break
					}
				}
			}
		} catch (error) {
			handleError(error).default($t('t_12_1745457489076'))
		} finally {
			saving.value = false
		}
	}

	/**
	 * 运行流程图
	 * 触发流程图的执行
	 */
	const handleRun = () => {
		message.info($t('t_8_1744861189821'))
		// 这里可以添加实际的运行逻辑
	}

	/**
	 * 流程图缩放控制
	 * @param {number} type - 缩放类型 1:缩小，2:放大
	 */
	const handleZoom = (type: number) => {
		setflowZoom(type)
	}

	/**
	 * 返回上一级
	 */
	const goBack = () => {
		setZoomValue(100)
		router.back()
	}

	/**
	 * 初始化流程图数据
	 */
	const initData = () => {
		resetWorkflowData()
		if (props.isEdit && props.node) {
			updateFlowData(props.node)
			return
		}

		initFlowData()
		if (!isCreating) return

		const start = flowData.value.childNode
		steps.quick = start.childNode
		const type = (route.query.type ?? props.type) === 'advanced' ? 'advanced' : 'quick'
		workflowType.value = type
		start.childNode = steps[type]

		// 只在新建时分配一次默认执行时间，切换模板和保存都沿用开始节点的配置。
		const { hour, minute } = start.config ?? {}
		if (start.type === 'start' && (hour === undefined || minute === undefined || (hour === 1 && minute === 0))) {
			start.config = {
				...start.config,
				hour: Math.floor(Math.random() * 4) + 1,
				minute: Math.floor(Math.random() * 12) * 5,
			}
		}
	}

	// 如果传入了node，则当node变化时更新store中的flowData
	if (props.node) {
		watch(
			() => props.node,
			(newVal) => {
				updateFlowData(newVal)
			},
			{ deep: true },
		)
	}

	return {
		flowData,
		selectedNodeId,
		isCreating,
		workflowType,
		switchTemplate,
		saving,
		handleSaveConfig,
		handleZoom,
		handleRun,
		goBack,
		initData,
	}
}

/**
 * 添加节点控制器
 * 用于处理添加节点的业务逻辑
 */
export function useAddNodeController() {
	// 使用store获取所有需要的方法和状态
	const store = useStore()

	/**
	 * 是否显示添加节点选择框
	 * @type {Ref<boolean>}
	 */
	const isShowAddNodeSelect = ref(false)

	/**
	 * 定时器
	 * @type {Ref<number | null>}
	 */
	const timer = ref<number | null>(null)

	/**
	 * 显示节点选择
	 * @param {boolean} flag - 是否显示
	 * @param {NodeNum} [nodeType] - 节点类型
	 */
	const showNodeSelect = (flag: boolean, nodeType?: NodeNum) => {
		if (!flag) {
			clearTimeout(timer.value as number)
			timer.value = window.setTimeout(() => {
				isShowAddNodeSelect.value = flag
			}, 200) as unknown as number
		} else {
			isShowAddNodeSelect.value = false
			isShowAddNodeSelect.value = flag
		}
		// 设置添加节点选择状态
		if (nodeType) {
			setShowAddNodeSelect(flag, nodeType)
		}
	}

	/**
	 * 添加节点数据
	 * @param {BaseNodeData} parentNode - 父节点
	 * @param {NodeNum} type - 生成节点类型
	 */
	const addNodeData = (parentNode: BaseNodeData, type: NodeNum) => {
		console.log(parentNode, type)
		// 设置添加节点选择状态
		isShowAddNodeSelect.value = false
		// 判断是否存储节点配置数据
		if (parentNode.id) addNode(parentNode.id, type, { id: uuidv4() })
	}

	/**
	 * 添加节点选中状态
	 */
	const itemNodeSelected = () => {
		clearTimeout(timer.value as number)
	}

	// 获取添加节点选择
	getAddNodeSelect()

	return {
		...store,
		addNodeData,
		itemNodeSelected,
		isShowAddNodeSelect,
		showNodeSelect,
	}
}
