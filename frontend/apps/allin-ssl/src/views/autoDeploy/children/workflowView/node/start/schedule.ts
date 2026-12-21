import type { StartNodeConfig } from '@components/FlowChart/types'
import { $t } from '@locales/index'

// 与调度器一致，周日为 0，弹窗从周一开始排列。
export const getWeekOptions = () => [
	{ label: $t('t_1_1744942116527'), value: 1 },
	{ label: $t('t_2_1744942117890'), value: 2 },
	{ label: $t('t_3_1744942117885'), value: 3 },
	{ label: $t('t_4_1744942117738'), value: 4 },
	{ label: $t('t_5_1744942117167'), value: 5 },
	{ label: $t('t_6_1744942117815'), value: 6 },
	{ label: $t('t_7_1744942117862'), value: 0 },
]

function isIntegerInRange(value: number | undefined, min: number, max: number): value is number {
	return value !== undefined && Number.isInteger(value) && value >= min && value <= max
}

export function formatStartSchedule(config: StartNodeConfig): string {
	if (config?.exec_type !== 'auto') return ''

	const { type, hour, minute, week, month } = config
	if (!isIntegerInRange(hour, 0, 23) || !isIntegerInRange(minute, 0, 59)) return ''

	const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
	if (type === 'day') return `${$t('t_2_1744875938555')} ${time}`
	if (type === 'week') {
		const weekday = getWeekOptions().find(option => option.value === week)?.label
		return weekday ? `${$t('t_workflow_weekly', { weekday })} ${time}` : ''
	}
	if (type === 'month' && isIntegerInRange(month, 1, 31)) {
		return `${$t('t_workflow_monthly', { day: month })} ${time}`
	}
	return ''
}
