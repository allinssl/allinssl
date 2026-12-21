import { defineStore } from 'pinia'
import { getCertList, uploadCert, deleteCert } from '@/api/cert'
import { useError } from '@baota/hooks/error'
import { $t } from '@locales/index'
import type { CertItem, UploadCertParams, CertListParams } from '@/types/cert'
import type { TableResponse } from '@baota/naive-ui/types/table'

// 导入错误处理钩子
const { handleError } = useError()

/**
 * 证书管理状态 Store
 * @description 用于管理证书相关的状态和操作，包括证书列表、上传、下载等
 */
export const useCertManageStore = defineStore('cert-manage-store', () => {
	/**
	 * 获取证书列表
	 * @description 根据分页参数获取证书列表数据
	 * @param {CertListParams} params - 查询参数
	 * @returns {Promise<TableResponse<T>>} 返回列表数据和总数
	 */
	const fetchCertList = async <T = CertItem,>(params: CertListParams): Promise<TableResponse<T> & { failed: boolean }> => {
		try {
			const result = await getCertList(params).fetch()
			return {
				list: (result?.data || []) as T[],
				total: result?.count ?? 0,
				failed: !result?.status,
			}
		} catch (error) {
			handleError(error)
			return { list: [] as T[], total: 0, failed: true }
		}
	}

	/**
	 * 下载证书
	 * @description 下载指定ID的证书文件
	 * @param {number} id - 证书ID
	 * @returns {Promise<boolean>} 是否下载成功
	 */
	const downloadExistingCert = (id: string) => {
		try {
			const link = document.createElement('a')
			link.href = '/v1/cert/download?id=' + id
			link.target = '_blank'
			link.click()
		} catch (error) {
			handleError(error).default($t('t_38_1745227838813'))
		}
	}

	/**
	 * 上传证书
	 * @description 上传新证书
	 * @param {UploadCertParams} params - 上传证书参数
	 * @returns {Promise<boolean>} 是否上传成功
	 */
	const uploadNewCert = async (params: UploadCertParams, notify = true) => {
		try {
			const { message, fetch } = uploadCert(params)
			message.value = notify
			return (await fetch())?.status
		} catch (error) {
			handleError(error)
			return false
		}
	}

	/**
	 * 删除证书
	 * @description 删除指定ID的证书
	 * @param {number} id - 证书ID
	 * @returns {Promise<boolean>} 是否删除成功
	 */
	const deleteExistingCert = async (id: string, notify = true) => {
		try {
			const { message, fetch } = deleteCert({ id })
			message.value = notify
			return (await fetch())?.status
		} catch (error) {
			handleError(error)
			return false
		}
	}

	return {
		fetchCertList,
		downloadExistingCert,
		uploadNewCert,
		deleteExistingCert,
	}
})

export const useStore = useCertManageStore
