import type { TreeOption } from 'naive-ui'
import type { CertChainNode, MonitorDetailInfo } from '@/types/monitor'

// 首次检测前或无法连接时，接口只返回监控信息。
export function monitorStatus(detail: Partial<MonitorDetailInfo>) {
	if (detail.valid === 1) return { text: '证书有效', type: 'success' } as const
	if (detail.valid === 0 && !detail.last_time) return { text: '待检测', type: 'default' } as const
	if (detail.valid == null) return { text: '未知', type: 'default' } as const
	return { text: detail.not_after ? '证书无效' : '检测异常', type: 'error' } as const
}

interface ValidityPeriod {
	label: string
	value: number | null
	type: 'success' | 'warning' | 'error' | 'default'
	percent: number | null
	start: string
	end: string
}

function parseServerTime(value?: string) {
	if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)) return null
	// 三个时间都来自服务端同一时区，统一按 UTC 刻度做差，避开浏览器时区和夏令时。
	const iso = `${value.replace(' ', 'T')}.000Z`
	const date = new Date(iso)
	// 回读校验，排除被 Date 自动进位的无效日期。
	if (!Number.isFinite(date.getTime()) || date.toISOString() !== iso) return null
	return { time: date.getTime(), date: value.slice(0, 10) }
}

export function validityPeriod(detail: Partial<MonitorDetailInfo>): ValidityPeriod {
	const start = parseServerTime(detail.not_before)
	const end = parseServerTime(detail.not_after)
	const checked = parseServerTime(detail.last_time)
	let percent: number | null = null
	if (start && end && checked && end.time > start.time) {
		const elapsed = (checked.time - start.time) / (end.time - start.time)
		percent = Math.min(100, Math.max(0, elapsed * 100))
	}

	const period = { percent, start: start?.date ?? '', end: end?.date ?? '' }
	const days = detail.days_left
	if (days == null || !Number.isFinite(days)) {
		return { ...period, label: '剩余有效期', value: null, type: 'default' }
	}

	// 服务端将不足一天的间隔截为 0，用检测时间和到期时间区分方向。
	const expired = days < 0 || (days === 0 && checked && end && checked.time >= end.time)
	return {
		...period,
		label: expired ? '已过期' : '剩余有效期',
		value: Math.abs(days),
		type: days <= 7 ? 'error' : days <= 30 ? 'warning' : 'success',
	}
}

interface ChainItem extends TreeOption {
	role: '终端证书' | '中间证书' | '根证书'
}

export function certificateChain(certificate?: CertChainNode | null) {
	if (!certificate) return null
	const nodes: ChainItem[] = []
	let branched = false
	function visit(node: CertChainNode): ChainItem {
		// 服务器可能未返回根证书，末级不一定是根证书。
		const root = !node.children?.length && node.subject && node.subject === node.issuer
		const item: ChainItem = {
			key: nodes.length,
			label: node.common_name || node.subject || '-',
			role: !nodes.length ? '终端证书' : root ? '根证书' : '中间证书',
		}
		nodes.push(item)
		if (node.children?.length) {
			if (node.children.length > 1) branched = true
			item.children = node.children.map(visit)
		}
		return item
	}
	const tree = visit(certificate)
	return { nodes, tree: branched ? [tree] : null }
}
