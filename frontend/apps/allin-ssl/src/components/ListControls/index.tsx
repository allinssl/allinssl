import { defineComponent, type PropType } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import { NButton, NIcon, NInput, NSelect, NText, useThemeVars, type DataTableColumns } from 'naive-ui'
import { Search } from '@vicons/ionicons5'
import { useSearch, useTable } from '@baota/naive-ui/hooks'
import type { UseTableOptions } from '@baota/naive-ui/types/table'
import { tableTheme } from '@config/theme'
import { listTableLayout } from './columns'

export { LIST_NAME_WIDTH, LIST_SELECTION_WIDTH, listTableLayout } from './columns'

export function useListTable<T, Z extends Record<string, any>>(
	options: UseTableOptions<T, Z>,
	transformColumns: (visible: DataTableColumns<T>) => DataTableColumns<T> = visible => visible,
) {
	const narrow = useMediaQuery('(max-width: 540px)')
	return useTable<T, Z>({
		...options,
		resolveLayout: visible => ({
			...listTableLayout(transformColumns(visible), { narrow: narrow.value }),
			// 独立挂载的弹窗也使用统一的表格样式。
			themeOverrides: tableTheme,
		}),
	})
}

export const ListSearch = defineComponent({
	name: 'ListSearch',
	props: {
		value: { type: String, required: true },
		placeholder: { type: String, required: true },
		onUpdateValue: { type: Function as PropType<(value: string) => void>, required: true },
		onSearch: { type: Function as PropType<(value: string) => void>, required: true },
	},
	setup(props) {
		const submit = () => props.onSearch(props.value.trim())
		return () => (
			<NInput
				clearable size="medium" style={{ width: '215px', maxWidth: '100%' }}
				value={props.value} placeholder={props.placeholder} inputProps={{ 'aria-label': props.placeholder }}
				onUpdateValue={props.onUpdateValue} onClear={() => props.onSearch('')}
				onKeydown={event => {
					if (event.key === 'Enter' && !event.isComposing && event.target instanceof HTMLInputElement) submit()
				}}
				v-slots={{
					suffix: () => (
						<NButton text aria-label="搜索" onClick={submit}>
							<NIcon size={16} component={Search} />
						</NButton>
					),
				}}
			/>
		)
	},
})

export function useListSearch(options: Parameters<typeof useSearch>[0]) {
	const search = useSearch(options)
	const SearchComponent: typeof search.SearchComponent = (props = {}) => (
		<ListSearch
			class={props.class} placeholder={props.placeholder ?? options?.placeholder ?? '请输入搜索内容'}
			value={search.value.value} onUpdateValue={search.setValue}
			onSearch={value => {
				search.setValue(value)
				search.search(true)
			}}
		/>
	)
	return { ...search, SearchComponent }
}

const batchOptions = [{ label: '删除', value: 'delete' }]

export const ListBatchActions = defineComponent({
	name: 'ListBatchActions',
	props: {
		count: { type: Number, required: true },
		action: { type: String, default: 'delete' },
		onAction: { type: Function as PropType<() => void>, required: true },
		buttonClass: String,
	},
	emits: { 'update:action': (value: string) => typeof value === 'string' },
	setup(props, { emit }) {
		const theme = useThemeVars()
		return () => {
			const disabled = props.count === 0
			const count = `已选中 ${props.count} 项`
			return (
				<div class="flex items-center gap-3 flex-wrap max-w-full">
					<NSelect
						size="medium" disabled={disabled} style={{ width: '120px' }} aria-label="选择批量操作"
						options={batchOptions} value={props.action} onUpdateValue={value => emit('update:action', value)}
					/>
					<NButton size="medium" type="primary" class={props.buttonClass} disabled={disabled} onClick={props.onAction}>
						批量操作
					</NButton>
					<NText depth={3} style={{ fontSize: theme.value.fontSizeMini }} aria-live="polite">{count}</NText>
				</div>
			)
		}
	},
})
