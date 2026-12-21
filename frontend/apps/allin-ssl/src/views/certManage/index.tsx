import { computed, defineComponent, nextTick, ref, shallowRef } from 'vue'
import { useElementSize } from '@vueuse/core'
import { useRouter } from 'vue-router'
import {
	NButton, NCheckbox, NConfigProvider, NDataTable, NDescriptions, NDescriptionsItem, NEllipsis, NEmpty,
	NFlex, NList, NListItem, NResult, NSelect, NSpin, NTag, NText,
	type DataTableColumns,
} from 'naive-ui'
import { ListBatchActions, ListSearch, LIST_SELECTION_WIDTH, LIST_NAME_WIDTH } from '@components/ListControls'
import { tableTheme } from '@config/theme'
import { $t } from '@locales/index'
import type { CertItem } from '@/types/cert'
import { calculateRemainingDays, useController } from './useController'
import CertificateDialog, { type CertPanel } from './components/CertificateDialog'

const statuses = [
	{ label: '全部状态', value: 0 },
	{ label: '正常', value: 2 },
	{ label: '即将过期', value: 1 },
	{ label: '已过期', value: -1 },
]

const rowKey = (row: CertItem) => String(row.id)
const source = (row: CertItem) => $t(row.source === 'upload' ? 't_23_1745227838699' : 't_22_1745227838154')
const domain = (row: CertItem) => <NEllipsis lineClamp={2} style={{ overflowWrap: 'anywhere' }}>{row.domains}</NEllipsis>

function validity(row: CertItem) {
	const days = calculateRemainingDays(row)
	if (days === null) return <NText depth={3}>时间未知</NText>
	if (days <= 0) return <NTag size="small" type="error">{days ? '已过期 ' + Math.abs(days) + ' 天' : '已到期'}</NTag>
	if (days < 30) return <NTag size="small" type="warning">{days} 天后到期</NTag>
	return <NTag size="small" type="success">剩余 {days} 天</NTag>
}

export default defineComponent({
	name: 'CertManage',
	setup() {
		const {
			loading, loadFailed, data, param, fetch, handlePageChange, searchValue, applyFilters,
			checkedRowKeysRef: checked, handleCheck, PageComponent, downloadExistingCert, handlePageSizeChange, pageSizeOptions,
		} = useController()
		const router = useRouter()
		// 根据侧栏折叠后的可用空间切换表格和列表。
		const container = ref<HTMLElement>()
		const { width } = useElementSize(container)
		const mobile = computed(() => width.value > 0 && width.value < 700)
		// 宽表为颁发者留出 140px，紧凑表为两行证书时间留出 210px。
		const compact = computed(() => width.value < 1088)
		const sizes = pageSizeOptions.value.map(value => ({ value, label: value + ' / 页' }))
		const panel = shallowRef<CertPanel | null>(null)
		const showDialog = ref(false)
		const rows = computed(() => data.value.list)
		const hasQuery = computed(() => Boolean(param.value.search || param.value.status))

		async function open(value: CertPanel) {
			panel.value = value
			// 先挂载弹窗，再切换 show，让 NModal 处理首次打开的过渡。
			await nextTick()
			showDialog.value = true
		}

		function clearFilters() {
			searchValue.value = ''
			applyFilters('', null)
		}

		function toggle(ids: string[], select: boolean) {
			const next = new Set(checked.value)
			for (const id of ids) select ? next.add(id) : next.delete(id)
			handleCheck([...next])
		}

		async function afterChange(deleted: string[]) {
			if (deleted.length) toggle(deleted, false)
			await fetch()
			// 跨页勾选可能包含筛选外的证书，以服务端返回的总数判断末页。
			if (loadFailed.value || !deleted.length || rows.value.length) return
			const lastPage = Math.max(1, Math.ceil(data.value.total / (param.value.limit ?? 10)))
			if ((param.value.p ?? 1) > lastPage) handlePageChange(lastPage)
		}

		const actions = (row: CertItem) => (
			<NFlex justify="end" wrap={false}>
				<NButton text type="primary" onClick={() => open({ mode: 'view', row })}>查看</NButton>
				<NButton text type="primary" onClick={() => downloadExistingCert(rowKey(row))}>{$t('t_25_1745227838080')}</NButton>
				<NButton text type="error" onClick={() => open({ mode: 'delete', ids: [rowKey(row)], domain: row.domains })}>
					{$t('t_12_1745215914312')}
				</NButton>
			</NFlex>
		)

		const columns = computed<DataTableColumns<CertItem>>(() => {
			const details: DataTableColumns<CertItem> = compact.value ? [
				{
					key: 'domains', title: '域名与来源', width: LIST_NAME_WIDTH,
					render: row => (
						<NFlex vertical size={0}>
							{domain(row)}
							<NEllipsis><NText depth={3}>{source(row)}　{row.issuer}</NText></NEllipsis>
						</NFlex>
					),
				},
			] : [
				{ key: 'domains', title: $t('t_17_1745227838561'), width: LIST_NAME_WIDTH, render: domain },
				{ key: 'issuer', title: $t('t_18_1745227838154'), ellipsis: { tooltip: true } },
				{ key: 'source', title: $t('t_21_1745227837972'), width: 90, render: source },
			]
			const dates: DataTableColumns<CertItem> = compact.value ? [
				{
					key: 'end_time', title: '证书时间',
					render: row => <NFlex vertical size={0}><span>到期　{row.end_time}</span><span>添加　{row.create_time}</span></NFlex>,
				},
			] : [
				{ key: 'end_time', title: $t('t_20_1745227838813'), width: 170 },
				{ key: 'create_time', title: $t('t_24_1745227839508'), width: 170 },
			]
			return [
				{ type: 'selection', width: LIST_SELECTION_WIDTH },
				...details,
				{ key: 'end_day', title: '剩余有效期', width: 130, render: validity },
				...dates,
				{ key: 'actions', title: $t('t_8_1745215914610'), align: 'right', width: 148, render: actions },
			]
		})

		function emptyState() {
			if (loading.value) return null
			if (loadFailed.value) return (
				<NResult status="error" size="small" title="证书列表加载失败"
					v-slots={{ footer: () => <NButton onClick={() => fetch()}>重新加载</NButton> }}
				/>
			)
			return (
				<NEmpty description={hasQuery.value ? '没有匹配的证书' : '暂无证书'}
					v-slots={{
						extra: () => hasQuery.value
							? <NButton text type="primary" onClick={clearFilters}>清空筛选</NButton>
							: <NButton text type="primary" onClick={() => router.push('/cert-apply')}>申请证书</NButton>,
					}}
				/>
			)
		}

		function mobileList() {
			const selected = rows.value.filter(row => checked.value.includes(rowKey(row))).length
			return (
				<NSpin show={loading.value}>
					<NList bordered>
						{!rows.value.length ? <NListItem>{emptyState()}</NListItem> : <>
							<NListItem>
								<NCheckbox
									checked={selected === rows.value.length}
									indeterminate={selected > 0 && selected < rows.value.length}
									onUpdateChecked={value => toggle(rows.value.map(rowKey), value)}
								>全选本页</NCheckbox>
							</NListItem>
							{rows.value.map(row => (
								<NListItem key={row.id}>
									<NFlex vertical style={{ overflowWrap: 'anywhere' }}>
										<NCheckbox checked={checked.value.includes(rowKey(row))} onUpdateChecked={value => toggle([rowKey(row)], value)}>
											{row.domains}
										</NCheckbox>
										<NDescriptions column={1} size="small" labelPlacement="left">
											<NDescriptionsItem label={$t('t_18_1745227838154')}>{row.issuer}</NDescriptionsItem>
											<NDescriptionsItem label={$t('t_21_1745227837972')}>{source(row)}</NDescriptionsItem>
											<NDescriptionsItem label="剩余有效期">{validity(row)}</NDescriptionsItem>
											<NDescriptionsItem label={$t('t_20_1745227838813')}>{row.end_time}</NDescriptionsItem>
											<NDescriptionsItem label={$t('t_24_1745227839508')}>{row.create_time}</NDescriptionsItem>
										</NDescriptions>
										{actions(row)}
									</NFlex>
								</NListItem>
							))}
						</>}
					</NList>
				</NSpin>
			)
		}

		return () => (
			<section ref={container} class="mx-auto max-w-[1600px] w-full p-6" aria-label={$t('t_2_1744258111238')}>
				{/* 隔离其他页面针对 .n-data-table、.n-tag 等全局类的样式。 */}
				<NConfigProvider abstract clsPrefix="cert">
					<NFlex vertical size={12}>
						<NFlex align="center" justify="end">
							<NButton type="primary" onClick={() => open({ mode: 'upload' })}>{$t('t_13_1745227838275')}</NButton>
							<NSelect
								style={{ width: '128px', marginLeft: 'auto' }} aria-label="证书状态"
								options={statuses} value={param.value.status}
								onUpdateValue={(value: number) => applyFilters(param.value.search || '', value || null)}
							/>
							<ListSearch
								value={searchValue.value} onUpdateValue={value => { searchValue.value = value }}
								onSearch={value => applyFilters(value, param.value.status || null)}
								placeholder="按域名搜索"
							/>
						</NFlex>
						{mobile.value ? mobileList() : (
							<NDataTable
								themeOverrides={tableTheme}
								remote loading={loading.value} data={rows.value} columns={columns.value}
								rowKey={rowKey} checkedRowKeys={checked.value} onUpdateCheckedRowKeys={handleCheck}
								tableLayout="fixed" scrollX={compact.value ? 728 : undefined} v-slots={{ empty: emptyState }}
							/>
						)}
						<NFlex align="center" class="mt-4">
							<NFlex align="center">
								<ListBatchActions
									count={checked.value.length}
									onAction={() => open({ mode: 'delete', ids: checked.value.map(String) })}
								/>
								{!!checked.value.length && <NButton text type="primary" onClick={() => handleCheck([])}>取消选择</NButton>}
							</NFlex>
							{data.value.total > 0 && <NFlex align="center" size="small" style={{ marginLeft: 'auto' }}>
								<PageComponent size={mobile.value ? 'small' : 'medium'} simple={mobile.value} pageSlot={width.value < 1024 ? 5 : 7} />
								{mobile.value && <NSelect size="small" style={{ width: '90px' }} aria-label="每页条数" value={param.value.limit}
									options={sizes} onUpdateValue={handlePageSizeChange}
								/>}
							</NFlex>}
						</NFlex>
					</NFlex>
					{panel.value && <CertificateDialog
						panel={panel.value} show={showDialog.value}
						onClose={() => { showDialog.value = false }}
						onAfterLeave={() => { panel.value = null }}
						onChanged={afterChange}
					/>}
				</NConfigProvider>
			</section>
		)
	},
})
