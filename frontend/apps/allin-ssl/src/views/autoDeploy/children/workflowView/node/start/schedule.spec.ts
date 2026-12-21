import { describe, expect, it } from 'vitest'
import type { StartNodeConfig } from '@components/FlowChart/types'
import { formatStartSchedule } from './schedule'

describe('formatStartSchedule', () => {
	const daily: StartNodeConfig = { exec_type: 'auto', type: 'day', hour: 2, minute: 0 }

	it.each<[StartNodeConfig, string]>([
		[daily, '每天 02:00'],
		[{ exec_type: 'auto', type: 'week', week: 1, hour: 9, minute: 5 }, '每周一 09:05'],
		[{ exec_type: 'auto', type: 'week', week: 0, hour: 0, minute: 0 }, '每周日 00:00'],
		[{ exec_type: 'auto', type: 'month', month: 15, hour: 23, minute: 59 }, '每月15日 23:59'],
	])('将 %j 格式化为 %s', (config, expected) => {
		expect(formatStartSchedule(config)).toBe(expected)
	})

	it('手动执行时忽略保留的周期和时间', () => {
		expect(formatStartSchedule({ ...daily, exec_type: 'manual' })).toBe('')
	})

	it.each<StartNodeConfig>([
		{ exec_type: 'auto', hour: 2, minute: 0 },
		{ exec_type: 'auto', type: 'day', minute: 0 },
		{ exec_type: 'auto', type: 'day', hour: 0 },
		{ ...daily, hour: 24 },
		{ ...daily, minute: -1 },
		{ ...daily, minute: 60 },
		{ ...daily, minute: 1.5 },
		{ ...daily, type: 'week' },
		{ ...daily, type: 'week', week: 7 },
		{ ...daily, type: 'month' },
		{ ...daily, type: 'month', month: 0 },
		{ ...daily, type: 'month', month: 32 },
	])('周期或时间缺失、无效时返回空字符串 %j', (config) => {
		expect(formatStartSchedule(config)).toBe('')
	})
})
