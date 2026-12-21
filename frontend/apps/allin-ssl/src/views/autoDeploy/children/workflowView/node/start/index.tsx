import { $t } from '@locales/index'
import { formatStartSchedule } from './schedule'
import rules from './verify'
import type { StartNodeConfig } from '@components/FlowChart/types'
import { useNodeHandler } from '@workflowView/lib/NodeHandler'
import Drawer from './model'
import { useBaseNodeValidator } from '@workflowView/lib/BaseNodeValidator'

interface NodeProps {
	node: {
		id: string
		config: StartNodeConfig
	}
}

export default defineComponent({
	name: 'StartNode',
	props: {
		node: {
			type: Object as PropType<{ id: string; config: StartNodeConfig }>,
			default: () => ({ id: '', config: {} }),
		},
	},
	setup(props: NodeProps, { expose }) {
		// 使用通用节点验证
		const renderContent = (valid: boolean, config: StartNodeConfig) => {
			if (!valid) return '未配置'
			if (config.exec_type !== 'auto') return $t('t_5_1744875940010')
			const label = $t('t_4_1744875940750')
			const schedule = formatStartSchedule(config)
			return schedule ? `${label} · ${schedule}` : label
		}

		const { renderNode } = useBaseNodeValidator(props, rules, renderContent)

		// 使用通用节点处理器
		const { handleNodeClick } = useNodeHandler<StartNodeConfig>()

		const handleNodeClicked = (selectedNode: Parameters<typeof handleNodeClick>[0]) => {
			handleNodeClick(selectedNode, (node) => <Drawer node={node} />)
		}

		// 暴露方法给父组件
		expose({
			handleNodeClick: handleNodeClicked,
		})

		return renderNode
	},
})
