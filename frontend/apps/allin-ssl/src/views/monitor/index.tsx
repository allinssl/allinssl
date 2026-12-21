import { defineComponent, onMounted } from 'vue'
import { NButton, NSpace, type DataTableRowKey } from 'naive-ui'

import { $t } from '@locales/index'
import { useThemeCssVar } from '@baota/naive-ui/theme'
import { ModuleRouterView as RouterView } from '@/modules'
import type { SiteMonitorItem } from '@/types/monitor'

import { useController } from './useController'

import BaseComponent from '@components/BaseLayout'
import { ListBatchActions } from '@components/ListControls'
import EmptyState from '@components/TableEmptyState'

/**
 * 监控管理组件
 * @description 提供证书监控的管理界面，包括列表展示、搜索、添加、编辑等功能
 */
export default defineComponent({
	name: 'MonitorManage',
	setup() {
		// 使用控制器获取数据和方法
		const {
			TableComponent,
			PageComponent,
			ColumnSettingsComponent,
			SearchComponent,
			checkedRowKeysRef,
			handleBatchDelete,
			fetch,
			openAddForm,
			openImportForm,
			isDetectionAddMonitor,
			hasChildRoutes,
		} = useController()

		// 获取主题CSS变量
		const cssVar = useThemeCssVar(['contentPadding', 'borderColor', 'headerHeight', 'iconColorHover'])

		// 组件挂载时初始化数据
		onMounted(() => {
			// 获取监控列表数据
			fetch()
			// 检测是否需要自动打开添加表单（从其他页面跳转而来）
			isDetectionAddMonitor()
		})

		// 返回渲染函数
		return () => (
			<div class="h-full flex flex-col" style={cssVar.value}>
				<div class="mx-auto max-w-[1600px] w-full p-6">
					{hasChildRoutes.value ? (
						<RouterView />
					) : (
						<BaseComponent
							v-slots={{
								// 头部左侧区域 - 添加按钮和导入按钮
								headerLeft: () => (
									<NSpace>
										<NButton type="primary" size="medium" class="px-5" onClick={openAddForm}>
											{$t('t_11_1745289354516')}
										</NButton>
										<NButton type="default" size="medium" class="px-5" onClick={openImportForm}>
											{$t('t_0_1752724141380')}
										</NButton>
									</NSpace>
								),
								// 头部右侧区域 - 搜索框和列设置
								headerRight: () => (
									<NSpace align="center" justify="end" size="medium">
										<ColumnSettingsComponent />
										<SearchComponent class="header-search" size="medium" placeholder={$t('t_12_1745289356974')} />
									</NSpace>
								),
								// 内容区域 - 监控表格
								content: () => (
									<div class="rounded-lg">
										<TableComponent
											checkedRowKeys={checkedRowKeysRef.value}
											onUpdateCheckedRowKeys={(keys: DataTableRowKey[]) => { checkedRowKeysRef.value = keys as string[] }}
											rowKey={(row: SiteMonitorItem) => row.id.toString()}
											size="medium"
											v-slots={{
												empty: () => <EmptyState addButtonText={$t('t_11_1745289354516')} onAddClick={openAddForm} />,
											}}
										/>
									</div>
								),
								footerLeft: () => (
									<div class="mt-4">
										<ListBatchActions count={checkedRowKeysRef.value.length} onAction={handleBatchDelete} />
									</div>
								),
								// 底部右侧区域 - 分页组件
								footerRight: () => (
									<div class="mt-4 flex justify-end">
										<PageComponent />
									</div>
								),
							}}
						></BaseComponent>
					)}
				</div>
			</div>
		)
	},
})
