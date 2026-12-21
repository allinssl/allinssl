import type { DataTableColumns } from 'naive-ui'

export const LIST_SELECTION_WIDTH = 40
export const LIST_NAME_WIDTH = 200

/** 仅处理当前可见列，不改写原始配置，调整窗口或隐藏列后可重新计算。 */
export function listTableLayout<T>(visible: DataTableColumns<T>, { minimumWidth = 360, narrow = false } = {}) {
	const first = visible.findIndex(column => !column.type)
	const columns: DataTableColumns<T> = visible.map((column, index) => {
		const copy = { ...column }
		if (column.type === 'selection') copy.width = LIST_SELECTION_WIDTH
		else if (index === first) {
			copy.width = LIST_NAME_WIDTH
			if ('key' in copy && !('render' in copy)) copy.ellipsis ??= { tooltip: true }
		}
		return copy
	})

	// 所有列都有固定宽度时，浏览器会按比例拉宽首列。让后面的普通列吸收多余空间。
	const scrollX = columns.reduce((total, column) => total + (Number(column.width) || 0), 0)
	const following = columns.slice(first + 1).filter(column => !column.type)
	const candidates = following.filter(column => !column.fixed)
	if (candidates.every(column => column.width)) {
		// 让日期、颁发者等较宽的列均分剩余空间，保留窄状态列和操作列的宽度。
		const wide = candidates.filter(column => Number(column.width) >= 150)
		const flexible = wide.length ? wide : following.slice(0, 1)
		for (const column of flexible) delete column.width
	}
	// 手机上固定的操作列会遮住名称，随表格一起滚动。只剩一个数据列时限制表格宽度。
	for (const column of columns) {
		if (column.fixed === 'right' && (narrow || !column.width)) delete column.fixed
	}
	const single = !following.length && scrollX > 0
	return {
		columns,
		tableLayout: 'fixed' as const,
		scrollX: single ? scrollX : Math.max(scrollX, minimumWidth),
		...(single && { style: { maxWidth: `${scrollX + 2}px` } }),
	}
}
