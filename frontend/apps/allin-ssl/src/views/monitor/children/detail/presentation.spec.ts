import { describe, expect, it } from 'vitest'
import type { CertChainNode, MonitorDetailInfo } from '@/types/monitor'
import { certificateChain, monitorStatus, validityPeriod } from './presentation'

const times = {
	not_before: '2024-02-29 12:00:00',
	last_time: '2024-03-10 12:00:00',
	not_after: '2024-05-19 12:00:00',
}

describe('monitorStatus', () => {
	it.each<[Partial<MonitorDetailInfo>, string, string]>([
		[{ valid: 1, verify_error: '证书即将过期' }, '证书有效', 'success'],
		[{ valid: -1, not_after: times.not_after }, '证书无效', 'error'],
		[{ valid: -1, last_time: times.last_time }, '检测异常', 'error'],
		[{ valid: 0, last_time: times.last_time }, '检测异常', 'error'],
		[{ valid: 0 }, '待检测', 'default'],
		[{}, '未知', 'default'],
	])('将 %j 显示为%s', (detail, text, type) => {
		expect(monitorStatus(detail)).toEqual({ text, type })
	})
})

describe('validityPeriod', () => {
	it('按上次检测时已用的有效期计算进度，保留小数和服务端日期', () => {
		expect(validityPeriod({ ...times, days_left: 70 })).toEqual({
			label: '剩余有效期', value: 70, type: 'success', percent: 12.5, start: '2024-02-29', end: '2024-05-19',
		})
	})

	it.each<[number, string]>([
		[31, 'success'], [30, 'warning'], [8, 'warning'], [7, 'error'], [1, 'error'],
	])('按接口剩余天数 %i 判断提示级别', (days, type) => {
		expect(validityPeriod({ ...times, days_left: days })).toMatchObject({
			label: '剩余有效期', value: days, type, percent: 12.5,
		})
	})

	it.each([
		['2024-05-19 11:59:59', '剩余有效期'],
		['2024-05-19 12:00:00', '已过期'],
		['2024-05-19 12:00:01', '已过期'],
	])('不足一天时按检测时间 %s 判断过期方向，天数保留 0', (last_time, label) => {
		expect(validityPeriod({ ...times, last_time, days_left: 0 })).toMatchObject({ label, value: 0, type: 'error' })
	})

	it('过期天数取正值，进度最多为 100%', () => {
		expect(validityPeriod({ ...times, last_time: '2024-05-22 12:00:00', days_left: -3 })).toMatchObject({
			label: '已过期', value: 3, type: 'error', percent: 100,
		})
	})

	it('生效前的进度为 0，生效后按秒计算', () => {
		const period = { not_before: '2024-02-29 23:59:58', not_after: '2024-03-01 00:00:02' }
		expect(validityPeriod({ ...period, last_time: '2024-02-29 23:59:57' }).percent).toBe(0)
		expect(validityPeriod({ ...period, last_time: '2024-02-29 23:59:59' }).percent).toBe(25)
	})

	it('未取得证书时不补日期、进度或天数', () => {
		expect(validityPeriod({ valid: -1, last_time: times.last_time })).toEqual({
			label: '剩余有效期', value: null, type: 'default', percent: null, start: '', end: '',
		})
	})

	it('天数缺失或无效时不从时间差推算天数', () => {
		for (const detail of [times, { ...times, days_left: NaN }, { ...times, days_left: Infinity }]) {
			expect(validityPeriod(detail)).toMatchObject({ value: null, type: 'default', percent: 12.5 })
		}
	})

	it('日期缺失或无效时仅显示可用的一端', () => {
		expect(validityPeriod({ not_after: times.not_after })).toMatchObject({ start: '', end: '2024-05-19', percent: null })
		expect(validityPeriod({ ...times, not_after: '2024-04-31 12:00:00' })).toMatchObject({
			start: '2024-02-29', end: '', percent: null,
		})
	})

	it('检测时间缺失、格式错误或有效期非正时不计算进度', () => {
		expect(validityPeriod({ not_before: times.not_before, not_after: times.not_after }).percent).toBeNull()
		expect(validityPeriod({ ...times, last_time: '2024-03-10T12:00:00Z' }).percent).toBeNull()
		expect(validityPeriod({ ...times, last_time: '2024-03-10 25:00:00' }).percent).toBeNull()
		expect(validityPeriod({ ...times, not_after: times.not_before }).percent).toBeNull()
		expect(validityPeriod({ ...times, not_after: '2024-02-28 12:00:00' }).percent).toBeNull()
	})
})

describe('certificateChain', () => {
	const root = { common_name: 'Root', subject: 'CN=Root', issuer: 'CN=Root' }
	const intermediate = { common_name: 'CA', subject: 'CN=CA', issuer: 'CN=Root' }
	const leaf = { common_name: '*.example.org', subject: 'CN=*.example.org', issuer: 'CN=CA' }

	it('按签发顺序展示单路径，没有证书时不渲染链路', () => {
		expect(certificateChain(null)).toBeNull()
		const chain = certificateChain({ ...leaf, children: [{ ...intermediate, children: [root] }] })
		expect(chain?.tree).toBeNull()
		expect(chain?.nodes.map(n => [n.role, n.label])).toEqual([
			['终端证书', '*.example.org'], ['中间证书', 'CA'], ['根证书', 'Root'],
		])
	})

	it('不把末级中间证书误标成根证书，名称为空时回退到主题', () => {
		const node: CertChainNode = { ...intermediate, common_name: '' }
		const chain = certificateChain({ ...leaf, children: [node] })
		expect(chain?.nodes[1]).toMatchObject({ role: '中间证书', label: 'CN=CA' })
	})

	it('有分支时保留父子关系，相同通用名称不共用节点标识', () => {
		const chain = certificateChain({ ...leaf, children: [intermediate, { ...intermediate, children: [root] }] })
		expect(chain?.tree?.[0]?.children).toHaveLength(2)
		expect(chain?.tree?.[0]?.children?.[1]?.children?.[0]?.label).toBe('Root')
		expect(new Set(chain?.nodes.map(node => node.key)).size).toBe(4)
	})
})
