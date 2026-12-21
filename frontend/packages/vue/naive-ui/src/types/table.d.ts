import type { DataTableColumns, DataTableInst, DataTableProps } from 'naive-ui'
import type { CSSProperties, Ref } from 'vue'

/** 列可见性配置接口 */
export interface ColumnVisibility {
	/** 列的显示状态，key为列的key，value为是否显示 */
	[columnKey: string]: boolean
}

/** 列设置状态接口 */
export interface ColumnSettingsState {
	/** 列可见性配置 */
	visibility: ColumnVisibility
	/** 表格唯一标识 */
	tableId: string
}

/** 列设置组件属性接口 */
export interface ColumnSettingsProps {
	/** 表格列配置 */
	columns: DataTableColumns
	/** 列可见性状态 */
	visibility: ColumnVisibility
	/** 可见性变更回调 */
	onVisibilityChange: (visibility: ColumnVisibility) => void
}

/** 表格请求参数接口 */
export interface TableRequestParams {
	/** 其他可能的查询参数 */
	[key: string]: any
}

/** 表格响应数据接口 */
export interface TableResponse<T = Record<string, unknown>> {
	/** 数据列表 */
	list: T[]
	/** 其他可能的响应数据 */
	total: number
}

/** 表格 Hook 配置项接口 */
export interface UseTableOptions<T = Record<string, any>, Z extends Record<string, any>>
	extends Partial<DataTableProps> {
	/** 表格列配置 */
	config: DataTableColumns<T>
	/** 根据可见列计算渲染布局，省略时沿用默认列宽和滚动行为。 */
	resolveLayout?: (visible: DataTableColumns<T>) => {
		columns: DataTableColumns<T>
		scrollX: number
		tableLayout: 'fixed' | 'auto'
		style?: CSSProperties
		themeOverrides?: DataTableProps['themeOverrides']
	} | undefined
	/** 数据请求函数 */
	request: <T>(params: Z) => Promise<TableResponse<T>>
	/** 默认请求参数 */
	defaultValue?: Ref<Z> | Z
	/** 监听参数 */
	watchValue?: string[] | boolean
	/** 本地存储 */
	storage?: string
	/** 分页字段别名映射 */
	alias?: { page: string; pageSize: string }
}

/**
 * 表格实例接口
 * 在基础表格实例的基础上添加表格渲染组件方法
 */
export interface TableInstanceWithComponent<T = Record<string, unknown>, Z = Record<string, unknown>> {
	/** 表格渲染组件：用于渲染整个表格的Vue组件 */
	TableComponent: (props: Record<string, unknown>, context: Record<string, unknown>) => JSX.Element
	/** 分页渲染组件：用于渲染分页组件的Vue组件 */
	PageComponent: (props: Record<string, unknown>, context: Record<string, unknown>) => JSX.Element
	/** 列设置渲染组件：用于渲染列设置下拉组件的Vue组件 */
	ColumnSettingsComponent: () => JSX.Element
	loading: Ref<boolean> // 加载状态
	tableAlias: Ref<{ total: string; list: string }> // 表格别名
	data: Ref<{ list: T[]; total: number }> // 表格数据引用
	total: Ref<number> // 总条数
	param: Ref<Z> // 表格请求参数引用
	config: Ref<DataTableColumns<T>> // 表格列配置引
	props: Ref<DataTableProps> // 表格属性引用
	reset: () => Promise<void> // 重置方法
	fetch: <T>(resetPage?: boolean) => Promise<T> // 触发方法
	example: Ref<DataTableInst> // 表格实例引用
	handlePageChange: (currentPage: number) => void // 分页改变
	handlePageSizeChange: (size: number) => void // 分页大小改变
	pageSizeOptions: Ref<number[]> // 分页大小选项
	/** 列可见性状态 */
	columnVisibility: Ref<ColumnVisibility>
	/** 切换列可见性 */
	toggleColumnVisibility: (columnKey: string) => void
	/** 重置列设置 */
	resetColumnSettings: () => void
}

/**
 * 表格分页实例接口
 * 在基础表格实例的基础上添加表格渲染组件方法
 */
export interface TablePageInstanceWithComponent {
	component: (props: Record<string, unknown>, context: Record<string, unknown>) => JSX.Element
	handlePageChange: (currentPage: number) => void
	handlePageSizeChange: (size: number) => void
	pageSizeOptions: Ref<number[]>
}

interface TablePageProps<T extends Record<string, any> = Record<string, any>> {
	/** 当前页码 */
	param: Ref<T>
	/** 总条数 */
	total: Ref<number>
	/** 字段别名映射 */
	alias?: { page?: string; pageSize?: string }
	/** 分页组件属性 */
	props?: PaginationProps
	/** 分页组件插槽 */
	slot?: PaginationSlots
}
