import { useNodeValidator } from '@components/FlowChart/lib/verify'
import { useStore } from '@components/FlowChart/useStore'
import { useThemeCssVar } from '@baota/naive-ui/theme'
import { PropType, computed, inject, onBeforeUnmount, watch, unref } from 'vue'

export interface BaseNodeProps<T = Record<string, any>> {
	node: {
		id: string
		config: T
	}
}

export function useBaseNodeValidator<T extends Record<string, any>>(
	props: BaseNodeProps<T>,
	rules: any,
	renderContent: (valid: boolean, config: T) => any,
) {
	// 注册验证器
	const { isRefreshNode } = useStore()
	// 初始化节点状态
	const { registerCompatValidator, validate, validationResult, unregisterValidator } = useNodeValidator()
	// 主题色
	const cssVar = useThemeCssVar(['warningColor', 'primaryColor'])

	// 是否有效
	const validColor = computed((): string => {
		return validationResult.value.valid ? 'var(--n-primary-color)' : 'var(--n-warning-color)'
	})

	const switchable = inject<boolean>('switchableWorkflow', false)
	const refresh = () => {
		registerCompatValidator(props.node.id, unref(rules), props.node.config)
		validate(props.node.id)
		if (isRefreshNode.value === props.node.id) isRefreshNode.value = null
	}

	// 切换后允许立即保存，当前模板的节点必须同步注册，旧模板的定时器不能再回写。
	watch(
		() => switchable ? [props.node.id, props.node.config, isRefreshNode.value] : isRefreshNode.value,
		(_, __, onCleanup) => {
			if (switchable) {
				const id = props.node.id
				refresh()
				onCleanup(() => unregisterValidator(id))
				return
			}
			const { stop } = useTimeoutFn(refresh, 500)
			onCleanup(stop)
		},
		{ immediate: true },
	)

	onBeforeUnmount(() => {
		if (!switchable) unregisterValidator(props.node.id)
	})

	// 渲染节点状态
	const renderNode = () => (
		<div style={cssVar.value} class="text-[12px]">
			<div style={{ color: validColor.value }}>{renderContent(validationResult.value.valid, props.node.config)}</div>
		</div>
	)

	return {
		validationResult,
		validColor,
		renderNode,
	}
}

// 通用节点组件
export default defineComponent({
	name: 'BaseNode',
	props: {
		node: {
			type: Object as PropType<{ id: string; config: Record<string, any> }>,
			default: () => ({ id: '', config: {} }),
		},
		rules: {
			type: Object,
			required: true,
		},
		renderContent: {
			type: Function as PropType<(valid: boolean, config: Record<string, any>) => any>,
			required: true,
		},
	},
	setup(props) {
		const { renderNode } = useBaseNodeValidator(
			props as BaseNodeProps<Record<string, any>>,
			props.rules,
			props.renderContent,
		)

		return renderNode
	},
})
