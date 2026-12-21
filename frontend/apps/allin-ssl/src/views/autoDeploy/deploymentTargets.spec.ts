import { describe, expect, it, vi } from 'vitest'
import { deploymentTargets } from './deploymentTargets'

// 直接用中文词表，保留真实的部署选项映射，无需初始化应用和语言环境。
vi.mock('@locales/index', async () => {
	const { default: zh } = await import('@locales/model/zhCN.json')
	return { $t: (key: keyof typeof zh) => zh[key] ?? key }
})

describe('deploymentTargets', () => {
	it('空配置、未选择目标和未知提供商不产生条目', () => {
		expect(deploymentTargets({})).toEqual([])
		expect(deploymentTargets({ provider: ' ', provider_id: 3 })).toEqual([])
		expect(deploymentTargets({ provider: 'btpanel-site', siteName: ' , ', provider_id: '3' })).toEqual([])
		expect(deploymentTargets({ provider: 'unknown', provider_data: { label: '生产机' } })).toEqual([])
	})

	it('宝塔站点按保存顺序拆分，兼容选择器数组，单条详情只包含对应站点', () => {
		const config = { provider: 'btpanel-site', provider_data: { label: ' 华东面板 ' } }
		const sites = ['a.com', 'b.com']
		const expected = sites.map(site => ({
			label: site + ' · 宝塔面板-网站',
			details: [['部署类型', '宝塔面板-网站'], ['站点', site], ['授权名称', '华东面板']],
		}))
		expect(deploymentTargets({ ...config, siteName: ' a.com, ,b.com,a.com ' })).toEqual(expected)
		expect(deploymentTargets({ ...config, siteName: [...sites, null, { name: '忽略' }] })).toEqual(expected)
	})

	it('区分面板授权、站点名称、站点 ID 和证书 ID', () => {
		expect(deploymentTargets({ provider: 'btpanel', provider_data: { label: '生产机' } })[0]?.label)
			.toBe('生产机 · 宝塔面板')
		expect(deploymentTargets({ provider: 'safeline-site', siteName: '应用一' })[0]?.label)
			.toBe('应用一 · 雷池WAF-网站')
		expect(deploymentTargets({ provider: '1panel-site', site_id: '23' })[0]?.label).toBe('站点 #23 · 1Panel-网站')
		expect(deploymentTargets({ provider: 'aliyun-esa', site_id: 42 })[0]?.details).toContainEqual(['站点 ID', '42'])
		expect(deploymentTargets({ provider: 'rainyun-sslcenter', cert_id: '7' })[0]?.label).toBe('证书 #7 · 证书中心')
	})

	it('SSH 优先使用授权名称，本地使用证书路径，均不展示私钥、命令或账号配置', () => {
		const config = {
			provider_data: { label: '生产机', data: { config: '{"password":"hidden"}' } },
			certPath: '/etc/ssl/fullchain.pem', keyPath: '/private/key.pem', key: 'hidden',
			beforeCmd: 'echo hidden', afterCmd: 'reload hidden', host: 'user:pass@server',
		}
		expect(deploymentTargets({ ...config, provider: 'ssh' })).toEqual([{
			label: '生产机 · SSH',
			details: [['部署类型', 'SSH'], ['证书路径', config.certPath], ['授权名称', '生产机']],
		}])
		expect(deploymentTargets({ ...config, provider: 'localhost', certPath: 'C:\\ssl\\site.pem' })).toEqual([{
			label: 'C:\\ssl\\site.pem · 本地部署',
			details: [['部署类型', '本地部署'], ['证书路径', 'C:\\ssl\\site.pem']],
		}])
	})

	it('腾讯云的多个域名分别展示，保留通配符和其他云服务的站点或区域信息', () => {
		const entries = deploymentTargets({ provider: 'tencentcloud-cdn', domain: 'a.com, *.b.com' })
		expect(entries.map(item => item.label)).toEqual(['a.com · 腾讯云CDN', '*.b.com · 腾讯云CDN'])
		expect(deploymentTargets({ provider: 'lecdn', domain: 'a.com', site_id: '123' })[0]?.details)
			.toContainEqual(['站点 ID', '123'])
		expect(deploymentTargets({ provider: 'aliyun-waf', domain: 'a.com', region: 'cn-hangzhou' })[0]?.details)
			.toContainEqual(['区域', 'cn-hangzhou'])
	})

	it('OSS 和 COS 以存储桶区分目标，七牛云 OSS 按绑定域名展示', () => {
		const config = { bucket: 'static-123', domain: 'img.example.com', region: 'ap-shanghai' }
		expect(deploymentTargets({ ...config, provider: 'tencentcloud-cos' })).toEqual([{
			label: 'static-123 · 腾讯云COS',
			details: [['部署类型', '腾讯云COS'], ['存储桶', 'static-123'], ['域名', 'img.example.com'], ['区域', 'ap-shanghai']],
		}])
		expect(deploymentTargets({ ...config, provider: 'aliyun-oss' })[0]?.label).toBe('static-123 · 阿里云OSS')
		expect(deploymentTargets({ ...config, provider: 'qiniu-oss' })[0]?.label).toBe('img.example.com · 七牛云-OSS')
	})

	it('插件和 Webhook 不读取参数、账号数据或 URL，旧配置用授权 ID 区分目标', () => {
		const config = {
			provider_id: '23', action: 'execute', params: { domain: 'hidden', token: 'hidden' },
			url: 'https://user:pass@example.com/?token=hidden', domain: 'stale.example.com',
			provider_data: { label: '推送服务', data: { config: 'hidden' } },
		}
		expect(deploymentTargets({ ...config, provider: 'plugin' })).toEqual([{
			label: '推送服务 · 插件', details: [['部署类型', '插件'], ['授权名称', '推送服务']],
		}])
		expect(deploymentTargets({ ...config, provider: 'webhook', provider_data: '{"label":"hidden"}' }))
			.toEqual([{ label: '授权 #23 · Webhook', details: [['部署类型', 'Webhook'], ['授权 ID', '23']] }])
	})

	it.each([
		'https://user:pass@example.com/', 'https://user:one,hidden,two@example.com/', 'user:pass@host',
		'{"key":"hidden"}', 'token=hidden', 'Bearer hidden', 'a.com; echo hidden',
	])('拒绝混入白名单字段的凭据或命令 %s', value => {
		expect(deploymentTargets({ provider: 'ssh', provider_id: 1, provider_data: { label: value }, certPath: value }))
			.toEqual([{ label: '授权 #1 · SSH', details: [['部署类型', 'SSH'], ['授权 ID', '1']] }])
		expect(deploymentTargets({ provider: 'tencentcloud-cdn', domain: value })).toEqual([])
		expect(deploymentTargets({ provider: 'btpanel-site', siteName: value })).toEqual([])
	})
})
