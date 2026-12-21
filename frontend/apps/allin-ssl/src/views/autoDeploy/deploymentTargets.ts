import { getDeployTypeOptions } from '@workflowView/lib/DeployUtils'
import type { WorkflowEntry } from './workflowSummary'

const providerNames = new Map<string, string>()
for (const { value, label } of getDeployTypeOptions()) {
	if (typeof value === 'string' && typeof label === 'string') {
		providerNames.set(value, label.replace(/\s+/g, ' ').trim())
	}
}

const siteProviders = ['btpanel-site', 'btpanel-dockersite', 'btpanel-singlesite', 'btwaf-site', 'safeline-site']
const multiDomainProviders = ['tencentcloud-cdn', 'tencentcloud-waf', 'tencentcloud-teo']
const domainProviders = [
	...multiDomainProviders, 'aliyun-cdn', 'aliyun-dcdn', 'aliyun-waf', 'volcengine-cdn', 'volcengine-dcdn',
	'baidu-cdn', 'huaweicloud-cdn', 'qiniu-cdn', 'qiniu-oss', 'doge-cdn', 'lecdn',
]

const plainName = /^(?!(?:basic|bearer) )(?:\*\.)?[\p{L}\p{N}][\p{L}\p{N}._·()（） -]{0,79}$/iu
export const domainName = /^(?:\*\.)?[\p{L}\p{N}_][\p{L}\p{N}_.-]{0,252}$/u
const resourceName = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$/
const filePath = /^(?:(?:[a-zA-Z]:)?[\\/](?![\\/])[\p{L}\p{N} ._()\\/-]+|[\p{L}\p{N}._-][\p{L}\p{N}._\\/-]*)$/u

function display(value: unknown, format: RegExp): string {
	const text = typeof value === 'string' ? value.trim() : ''
	return format.test(text) ? text : ''
}

function id(value: unknown): string {
	if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) return String(value)
	return display(value, /^[1-9]\d{0,19}$/)
}

// 编辑中的宝塔站点是数组，保存后与腾讯云的多域名一样用逗号分隔。
function targets(value: unknown, format: RegExp, multiple: boolean): string[] {
	const items: unknown[] = multiple && Array.isArray(value) ? value : [value]
	const result = new Set<string>()
	for (const item of items) {
		if (typeof item !== 'string') continue
		const names = (multiple ? item.split(',') : [item]).map(part => part.trim()).filter(Boolean)
		// 整串校验，避免将含逗号的 URL 凭据片段误作独立站点。
		if (names.every(name => format.test(name))) names.forEach(name => result.add(name))
	}
	return [...result]
}

export function deploymentTargets(config: Record<string, unknown>): WorkflowEntry[] {
	const provider = typeof config?.provider === 'string' ? config.provider.trim() : ''
	const name = providerNames.get(provider)
	if (!name) return []

	// 授权对象还包含账号配置，只取选择器的普通名称，不解析字符串或嵌套数据。
	const data = config.provider_data
	const auth = provider !== 'localhost' && data && typeof data === 'object' && 'label' in data
		? display(data.label, plainName) : ''
	const authId = !auth && provider !== 'localhost' ? id(config.provider_id) : ''

	const entry = (target: string, ...fields: [string, string][]): WorkflowEntry => {
		const details: WorkflowEntry['details'] = [['部署类型', name], ...fields.filter(([, value]) => value)]
		if (auth) details.push(['授权名称', auth])
		else if (authId) details.push(['授权 ID', authId])
		// 窄列截断时优先保留站点或服务器名，避免同一服务商的目标难以区分。
		return { label: target + ' · ' + name, details }
	}

	if (siteProviders.includes(provider)) {
		return targets(config.siteName, plainName, provider === 'btpanel-site')
			.map(site => entry(site, ['站点', site]))
	}
	if (provider === '1panel-site' || provider === 'aliyun-esa') {
		const site = id(config.site_id)
		return site ? [entry('站点 #' + site, ['站点 ID', site])] : []
	}
	if (provider === 'rainyun-sslcenter') {
		const cert = id(config.cert_id)
		return cert ? [entry('证书 #' + cert, ['证书 ID', cert])] : []
	}
	if (provider === 'aliyun-oss' || provider === 'tencentcloud-cos') {
		const bucket = display(config.bucket, resourceName)
		const domain = display(config.domain, domainName)
		if (!bucket && !domain) return []
		return [entry(bucket || domain, ['存储桶', bucket], ['域名', domain], ['区域', display(config.region, resourceName)])]
	}
	if (domainProviders.includes(provider)) {
		const region = provider === 'aliyun-waf' || provider.startsWith('volcengine-') || multiDomainProviders.includes(provider)
			? display(config.region, resourceName) : ''
		const site = provider === 'lecdn' ? id(config.site_id) : ''
		return targets(config.domain, domainName, multiDomainProviders.includes(provider))
			.map(domain => entry(domain, ['域名', domain], ['站点 ID', site], ['区域', region]))
	}
	if (provider === 'ssh' || provider === 'localhost') {
		const path = display(config.certPath, filePath)
		if (auth || path) return [entry(auth || path, ['证书路径', path])]
		if (provider === 'localhost') return []
	}
	// 面板、Webhook、插件等由授权指向目标。旧节点可能只保留授权 ID。
	return auth || authId ? [entry(auth || '授权 #' + authId)] : []
}
