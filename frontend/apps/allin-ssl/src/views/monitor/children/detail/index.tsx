import { defineComponent, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NButton, NSpin, NText, NEmpty, NFlex, NSkeleton, NList, NListItem } from 'naive-ui'
import { useListTable } from '@components/ListControls'
import MonitorDetail from './MonitorDetail'
import styles from '../../index.module.css'

// 工具和钩子
import { useError } from '@baota/hooks/error'

// API和类型
import { getMonitorDetail, getMonitorErrorRecord } from '@/api/monitor'
import type { MonitorDetailInfo, ErrorRecord, GetErrorRecordParams } from '@/types/monitor'

/**
 * 错误列表卡片组件
 */
const ErrorListCard = defineComponent({
	name: 'ErrorListCard',
	props: {
		monitorId: {
			type: Number,
			required: true,
		},
		compact: Boolean,
	},
	setup(props) {
		const { handleError } = useError()
		const loadFailed = ref(false)
		const errorMessage = (row: ErrorRecord) => (
			<div class={styles.error} style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{row.msg || '-'}</div>
		)

		// 错误记录表格配置
		const errorColumns = [
			{
				title: '错误时间',
				key: 'create_time',
				width: 200,
				render: (row: ErrorRecord) => row.create_time || '-',
			},
			{
				title: '错误消息',
				key: 'msg',
				render: errorMessage,
			},
		]

		// 错误记录请求函数
		const errorRecordRequest = async <T = ErrorRecord,>(params: GetErrorRecordParams) => {
			loadFailed.value = false
			try {
				const apiInstance = getMonitorErrorRecord(params)
				const response = await apiInstance.fetch()
				if (response.status === false) throw new Error(response.message)
				const { data, count } = response

				const result = {
					list: (data || []) as T[],
					total: count || 0,
				}
				return result
			} catch (error: unknown) {
				loadFailed.value = true
				handleError(error).default('获取错误记录失败，请稍后重试')
				return { list: [] as T[], total: 0 }
			}
		}

		// 创建表格实例
		const {
			TableComponent,
			PageComponent,
			data,
			param,
			loading: errorLoading,
			fetch: fetchErrorList,
		} = useListTable<ErrorRecord, GetErrorRecordParams>({
			config: errorColumns,
			request: errorRecordRequest,
			defaultValue: ref({
				id: props.monitorId,
				p: 1,
				limit: 10,
			}),
			alias: { page: 'p', pageSize: 'limit' },
			watchValue: ['p', 'limit'], // 监听分页参数变化
		})

		// 组件挂载时加载错误记录
		onMounted(async () => {
			// 使用useTable的fetch方法加载数据
			try {
				await fetchErrorList()
			} catch {
				// 错误处理已在errorRecordRequest中处理
			}
		})

		return () => {
			if (loadFailed.value) return (
				<NEmpty description="错误记录加载失败"
					v-slots={{ extra: () => <NButton onClick={() => fetchErrorList()}>重新加载</NButton> }}
				/>
			)
			if (!data.value.total && param.value.p === 1) {
				return errorLoading.value ? <NSkeleton text repeat={2} /> : <NEmpty description="暂无错误记录" />
			}
			return (
				<NFlex vertical>
					{props.compact ? (
						<NSpin show={errorLoading.value}>
							<NList>
								{data.value.list.map(row => (
									<NListItem key={row.id}>
										<NText depth={3}>{row.create_time || '-'}</NText>
										{errorMessage(row)}
									</NListItem>
								))}
							</NList>
						</NSpin>
					) : <TableComponent />}
					<NFlex justify="end">
						<PageComponent
							size={props.compact ? 'small' : 'medium'}
							pageSlot={props.compact ? 5 : 9}
							style={{ flexWrap: 'wrap', justifyContent: 'end', rowGap: '8px' }}
						/>
					</NFlex>
				</NFlex>
			)
		}
	},
})

/**
 * @component MonitorDetailView
 * @description 监控详情页面组件
 * 负责展示监控的详细信息，包括基本信息和证书内容信息
 */
export default defineComponent({
	name: 'MonitorDetailView',
	setup() {
		const route = useRoute()
		const router = useRouter()
		const { handleError } = useError()

		// 响应式数据
		const loading = ref(false)
		const detailData = ref<MonitorDetailInfo | null>(null)
		const monitorId = ref<number>(Number(route.query.id))

		/**
		 * 返回监控列表页面
		 */
		const goBack = (): void => {
			router.push('/monitor')
		}

		/**
		 * 获取监控详情数据
		 */
		const fetchDetailData = async (): Promise<void> => {
			if (!monitorId.value) {
				handleError(new Error('监控ID无效')).default('无效的监控ID，请返回监控列表重试')
				return
			}

			try {
				loading.value = true
				const { data, status } = await getMonitorDetail({ id: monitorId.value }).fetch()

				if (status && data) {
					detailData.value = data
				} else {
					handleError(new Error('获取监控详情失败')).default('获取监控详情失败，请稍后重试')
				}
			} catch (error) {
				handleError(error).default('获取监控详情失败，请稍后重试')
			} finally {
				loading.value = false
			}
		}

		// 组件挂载时获取数据
		onMounted(() => {
			fetchDetailData()
		})

		return () => (
			<MonitorDetail
				detail={detailData.value} loading={loading.value} onBack={goBack}
				v-slots={{
					default: ({ compact }: { compact: boolean }) => <ErrorListCard monitorId={monitorId.value} compact={compact} />,
				}}
			/>
		)
	},
})
