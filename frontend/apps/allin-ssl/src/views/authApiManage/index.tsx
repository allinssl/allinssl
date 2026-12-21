import { defineComponent } from 'vue'
import { NButton } from 'naive-ui'
import { $t } from '@locales/index'
import { useThemeCssVar } from '@baota/naive-ui/theme'
import { useController } from './useController'

import EmptyState from '@components/TableEmptyState'
import BaseComponent from '@components/BaseLayout'
import { ListBatchActions } from '@components/ListControls'

/**
 * 授权API管理页面组件
 * @description 展示授权API列表、提供添加、编辑、删除等功能的主页面组件
 */
export default defineComponent({
	name: 'AuthApiManage',
	setup() {
		const { TableComponent, PageComponent, SearchComponent, openAddForm, checkedRowKeysRef, batchActionRef, handleCheck, handleBatchAction } = useController()
		const cssVar = useThemeCssVar(['contentPadding', 'borderColor', 'headerHeight', 'iconColorHover'])

		return () => (
			<div class="h-full flex flex-col" style={cssVar.value}>
				<div class="mx-auto max-w-[1600px] w-full p-6">
					<BaseComponent
						v-slots={{
							headerLeft: () => (
								<NButton type="primary" size="medium" class="gradient-primary-btn px-5" onClick={openAddForm}>
									{$t('t_0_1745289355714')}
								</NButton>
							),
							headerRight: () => <SearchComponent class="header-search" size="medium" placeholder={$t('t_0_1745289808449')} />,
							content: () => (
								<div class="rounded-lg">
									<TableComponent
										checkedRowKeys={checkedRowKeysRef.value}
										onUpdateCheckedRowKeys={handleCheck}
										rowKey={(row: any) => row.id.toString()}
										size="medium"
										scroll-x="1560"
										v-slots={{
											empty: () => <EmptyState addButtonText={$t('t_0_1745289355714')} onAddClick={openAddForm} />,
										}}
									/>
								</div>
							),
							footerLeft: () => (
								<div class="mt-4">
									<ListBatchActions
										v-model:action={batchActionRef.value}
										count={checkedRowKeysRef.value.length}
										onAction={handleBatchAction}
									/>
								</div>
							),
							footerRight: () => (
								<div class="mt-4 flex justify-end">
									<PageComponent />
								</div>
							),
						}}
					/>
				</div>
			</div>
		)
	},
})
