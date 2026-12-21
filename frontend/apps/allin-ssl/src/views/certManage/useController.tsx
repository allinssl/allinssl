import { onMounted, ref } from 'vue'
import { useTable } from '@baota/naive-ui/hooks'
import { getDaysDiff } from '@baota/utils/date'
import type { CertItem, CertListParams } from '@/types/cert'
import { useStore } from './useStore'

/**
 * 计算证书剩余天数
 * @param cert 证书项
 * @returns 剩余天数，如果无法计算则返回 null
 */
export const calculateRemainingDays = (cert: CertItem): number | null => {
	// 首先尝试使用后端提供的 end_day 字段
	const endDay = Number(cert.end_day)
	if (!isNaN(endDay) && endDay !== 0) {
		return endDay
	}

	// 如果 end_day 无效，则根据 end_time 计算
	if (cert.end_time) {
		try {
			const endTime = new Date(cert.end_time)
			const currentTime = new Date()

			// 检查日期是否有效
			if (isNaN(endTime.getTime())) {
				return null
			}

			// 计算剩余天数
			const endDay = getDaysDiff(currentTime, endTime)
			return endDay
		} catch (error) {
			console.warn('计算证书剩余天数失败:', error)
			return null
		}
	}

	return null
}

/**
 * useController
 * @description 证书管理业务逻辑控制器
 * @returns {object} 返回controller对象
 */
export const useController = () => {
	const { fetchCertList, downloadExistingCert } = useStore()
	const searchValue = ref('')
	const checkedRowKeysRef = ref<(string | number)[]>([])
	const loadFailed = ref(false)

	const handleCheck: (rowKeys: (string | number)[]) => void = (rowKeys) => {
		checkedRowKeysRef.value = rowKeys
	}

	// 列随容器宽度切换，由页面直接传给 NDataTable。这里仅使用请求和分页。
	const { PageComponent, loading, param, data, fetch, handlePageChange, handlePageSizeChange, pageSizeOptions } = useTable<CertItem, CertListParams>({
		config: [],
		request: async <T,>(params: CertListParams) => {
			const result = await fetchCertList<T>(params)
			loadFailed.value = result.failed
			return result
		},
		defaultValue: { p: 1, limit: 10, search: '', status: 0 },
		alias: { page: 'p', pageSize: 'limit' },
		watchValue: ['p', 'limit', 'status'],
		storage: 'certManagePageSize',
	})

	// 搜索与筛选共享远端分页。使用分页入口发起一次请求，避免停留在不存在的页码。
	const applyFilters = (search: string, status: number | null) => {
		param.value.status = status ?? 0
		param.value.search = search.trim()
		handlePageChange(1)
	}

	onMounted(() => fetch())

	return {
		loading,
		loadFailed,
		data,
		param,
		fetch,
		handlePageChange,
		handlePageSizeChange,
		pageSizeOptions,
		searchValue,
		applyFilters,
		downloadExistingCert,
		PageComponent,
		checkedRowKeysRef,
		handleCheck,
	}
}
