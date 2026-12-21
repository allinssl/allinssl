import type { DataTableColumns } from 'naive-ui'
import { expect, it } from 'vitest'
import { listTableLayout } from '@components/ListControls/columns'

const columns: DataTableColumns = [
	{ type: 'selection' },
	{ key: 'name', width: 250 },
	{ key: 'status', width: 100 },
	{ key: 'created', width: 180 },
	{ key: 'updated', width: 180 },
	{ key: 'actions', fixed: 'right', width: 200 },
]

it('勾选列和名称列保持固定宽度，时间列分配多余空间，不修改原始列配置', () => {
	const layout = listTableLayout(columns)
	expect(layout.tableLayout).toBe('fixed')
	expect(layout.scrollX).toBe(900)
	expect(layout.columns.map(column => column.width)).toEqual([40, 200, 100, undefined, undefined, 200])
	expect(columns.map(column => column.width)).toEqual([undefined, 250, 100, 180, 180, 200])
})

it('使用第一列可见数据，隐藏其他列后首列不随容器拉伸', () => {
	const visible = columns.filter((_, i) => i === 0 || i === 2)
	const layout = listTableLayout(visible)
	expect(layout.columns.map(column => column.width)).toEqual([40, 200])
	expect(layout.scrollX).toBe(240)
	expect(layout.style?.maxWidth).toBe('242px')
})

it('无勾选列的表格保留弹性列和最小可滚动宽度', () => {
	const layout = listTableLayout([{ key: 'name' }, { key: 'msg' }, { key: 'time', width: 180 }], { minimumWidth: 600 })
	expect(layout.columns.map(column => column.width)).toEqual([200, undefined, 180])
	expect(layout.scrollX).toBe(600)
})

it('窄屏上的操作列随表格滚动，恢复宽屏后仍固定在右侧', () => {
	expect(listTableLayout(columns, { narrow: true }).columns.at(-1)?.fixed).toBeUndefined()
	expect(listTableLayout(columns).columns.at(-1)?.fixed).toBe('right')
})
