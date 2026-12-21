import { useHistoryController } from '@autoDeploy/useController'
import BaseComponent from '@components/BaseLayout'
import { $t } from '@locales/index'
import { NButton } from 'naive-ui'
import { ListBatchActions } from '@components/ListControls'

/**
 * 工作流执行历史模态框组件
 */
export default defineComponent({
	name: 'HistoryModal',
	props: {
		id: {
			type: String,
			required: true,
		},
	},
	setup(props) {
		const { TableComponent, PageComponent, fetch, checkedRowKeysRef, handleCheck, batchActionRef, handleBatchAction } = useHistoryController(props.id)
		onMounted(() => {
			fetch()
		})
		return () => (
			<div class="flex w-full">
				<BaseComponent
					v-slots={{
						header: () => (
							<div class="flex items-center justify-between mb-[1.6rem]">
								<NButton type="default" onClick={() => fetch()}>
									{$t('t_9_1746667589516')}
								</NButton>
							</div>
						),
						content: () => <TableComponent
							checkedRowKeys={checkedRowKeysRef.value}
							onUpdateCheckedRowKeys={handleCheck}
							rowKey={(row: any) => row.id.toString()}
						/>,
						footerRight: () => <PageComponent />,
						footerLeft: () => (
							<ListBatchActions
								v-model:action={batchActionRef.value}
								count={checkedRowKeysRef.value.length}
								onAction={handleBatchAction}
							/>
						),
					}}
				></BaseComponent>
			</div>
		)
	},
})
