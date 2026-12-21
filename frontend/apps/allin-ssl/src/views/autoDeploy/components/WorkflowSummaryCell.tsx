import { defineComponent, ref, type PropType } from 'vue'
import { NButton, NPopover, NText, type DataTableColumns } from 'naive-ui'
import type { WorkflowItem } from '@/types/workflow'
import { workflowSummary, type WorkflowEntry } from '../workflowSummary'
import styles from './WorkflowSummaryCell.module.css'

type Kind = 'apply' | 'deploy'

const WorkflowSummaryCell = defineComponent({
	name: 'WorkflowSummaryCell',
	props: {
		kind: { type: String as PropType<Kind>, required: true },
		entries: { type: Array as PropType<WorkflowEntry[]>, required: true },
	},
	setup(props) {
		const expanded = ref(false)
		const active = ref<number | null>(null)

		function item(entry: WorkflowEntry, index: number) {
			function show(visible: boolean) {
				if (visible) active.value = index
				else if (active.value === index) active.value = null
			}
			return (
				<NPopover
					key={index} trigger="hover" placement="top" show={active.value === index}
					onUpdateShow={show} onClickoutside={() => show(false)}
				>
					{{
						trigger: () => (
							<span
								class={styles.trigger} onFocusin={() => show(true)} onFocusout={() => show(false)}
								onKeydown={event => { if (event.key === 'Escape') show(false) }}
							>
								<NButton text onClick={() => show(true)}>
									<span class={styles.label}>{entry.label}</span>
								</NButton>
							</span>
						),
						default: () => (
							<div class={styles.detail}>
								{props.kind === 'apply' && <NText strong>{entry.label}</NText>}
								{entry.details.length > 0 && (
									<dl>
										{entry.details.map(([name, value]) => (
											<><dt><NText depth={3}>{name}</NText></dt><dd>{value}</dd></>
										))}
									</dl>
								)}
							</div>
						),
					}}
				</NPopover>
			)
		}

		return () => {
			const { entries, kind } = props
			if (!entries.length) return '-'
			const perLine = kind === 'apply' ? 2 : 1
			const limit = perLine * 2
			const count = expanded.value ? entries.length : Math.min(entries.length, limit)
			const lines = []
			for (let start = 0; start < count; start += perLine) {
				const last = start + perLine >= count
				const pair = entries.slice(start, start + perLine)
				lines.push(
					<div class={[styles.line, expanded.value && styles.expanded]} key={start}>
						{pair.map((entry, offset) => (
							<>
								{offset > 0 && !expanded.value && <NText depth={3} aria-hidden="true">/</NText>}
								{item(entry, start + offset)}
							</>
						))}
						{last && entries.length > limit && (
							<NButton
								text type="primary" class={styles.toggle} aria-expanded={expanded.value}
								onClick={() => {
									active.value = null
									expanded.value = !expanded.value
								}}
							>
								{expanded.value ? '收起' : '查看更多'}
							</NButton>
						)}
					</div>,
				)
			}
			return <div>{lines}</div>
		}
	},
})

/** 两列共享本行的解析结果，刷新列表后旧行可直接释放。 */
export function createSummaryColumns(): DataTableColumns<WorkflowItem> {
	const cache = new WeakMap<WorkflowItem, ReturnType<typeof workflowSummary>>()
	function render(row: WorkflowItem, kind: Kind) {
		let summary = cache.get(row)
		if (!summary) {
			summary = workflowSummary(row.content)
			cache.set(row, summary)
		}
		return <WorkflowSummaryCell key={`${row.id}-${kind}`} kind={kind} entries={summary[kind]} />
	}
	return [
		{ key: 'apply', title: '申请', width: 196, render: row => render(row, 'apply') },
		{ key: 'deploy', title: '部署', width: 196, render: row => render(row, 'deploy') },
	]
}
