import { ApiProjectConfig, CACertificateAuthorization } from '@config/data'
import { deploymentTargets, domainName } from './deploymentTargets'

export interface WorkflowEntry {
	label: string
	details: [string, string][]
}

type Config = Record<string, unknown>

function isRecord(value: unknown): value is Config {
	return !!value && typeof value === 'object' && !Array.isArray(value)
}

function decode(value: unknown): unknown {
	if (typeof value !== 'string') return value
	try {
		return JSON.parse(value)
	} catch {
		return null
	}
}

function text(value: unknown) {
	return typeof value === 'string' ? value.trim() : ''
}

function domains(value: unknown): string[] {
	const values = Array.isArray(value) ? value : [value]
	return values.flatMap(item => text(item).split(/[,，;；\s]+/)).filter(name => domainName.test(name))
}

// 每个域名只带上所在申请节点的展示字段，避免把整份节点配置传给悬浮层。
function applications(config: Config, privateCA: boolean): WorkflowEntry[] {
	const details: WorkflowEntry['details'] = []
	let names: string[]
	if (privateCA) {
		const san = decode(config.san)
		const cn = text(config.cn)
		const dnsNames = isRecord(san) ? domains(san.dns_names) : []
		names = domainName.test(cn) ? [cn, ...dnsNames] : dnsNames
		details.push(['私有 CA', text(config.name) || '自签证书'])
		if (Number(config.valid_days) > 0) details.push(['有效期', `${Number(config.valid_days)} 天`])
	} else {
		names = domains(config.domains)
		const ca = text(config.ca)
		const provider = text(config.provider)
		const authority = Object.values(CACertificateAuthorization).find(item => item.type === ca)
		if (/^[\w.-]+$/.test(ca)) details.push(['证书机构', authority?.name || ca])
		if (/^[\w.-]+$/.test(provider)) details.push(['DNS 服务商', ApiProjectConfig[provider]?.name || provider])
	}
	const algorithm = text(config.algorithm)
	if (/^[\w.-]+$/.test(algorithm)) details.push(['证书算法', algorithm])
	if (Number(config.end_day) > 0) details.push(['自动续签', `到期前 ${Number(config.end_day)} 天`])
	return [...new Set(names)].map(label => ({ label, details }))
}

export function workflowSummary(content: unknown) {
	const apply: WorkflowEntry[] = []
	const deploy: WorkflowEntry[] = []
	const pending = [decode(content)]
	const seen = new Set<Config>()

	// 按画布顺序遍历。先处理各条分支，再处理汇合后的后续节点。
	while (pending.length) {
		const node = pending.pop()
		if (!isRecord(node) || seen.has(node)) continue
		seen.add(node)
		const { type, config, childNode, conditionNodes } = node
		if (isRecord(config)) {
			if (type === 'apply' || type === 'private_ca') apply.push(...applications(config, type === 'private_ca'))
			if (type === 'deploy') deploy.push(...deploymentTargets(config))
		}
		if (childNode) pending.push(childNode)
		if (Array.isArray(conditionNodes)) {
			for (let i = conditionNodes.length - 1; i >= 0; i--) pending.push(conditionNodes[i])
		}
	}
	return { apply, deploy }
}
