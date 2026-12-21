import { expect, it, vi } from 'vitest'
import { workflowSummary } from './workflowSummary'

vi.mock('@locales/index', async () => {
	const { default: zh } = await import('@locales/model/zhCN.json')
	return { $t: (key: keyof typeof zh) => zh[key] ?? key }
})

it('按节点顺序取出申请域名，保留通配符与各自的配置，忽略上传证书', () => {
	const { apply, deploy } = workflowSummary(JSON.stringify({
		type: 'start',
		childNode: {
			type: 'apply',
			config: {
				domains: ' a.cn, *.a.cn，a.cn;b.cn；c.cn\n d.cn ', ca: 'letsencrypt', provider: 'aliyun',
				end_day: 30, algorithm: 'RSA2048', email: 'hidden', proxy: 'hidden',
			},
			childNode: {
				type: 'upload', config: { domains: 'not-applied.cn', key: 'hidden' },
				childNode: { type: 'apply', config: { domains: ['e.cn', 'f.cn'], ca: 'zerossl' } },
			},
		},
	}))
	expect(apply.map(item => item.label)).toEqual(['a.cn', '*.a.cn', 'b.cn', 'c.cn', 'd.cn', 'e.cn', 'f.cn'])
	expect(apply[0]?.details).toEqual([
		['证书机构', "Let's Encrypt"], ['DNS 服务商', '阿里云'], ['证书算法', 'RSA2048'], ['自动续签', '到期前 30 天'],
	])
	expect(apply[5]?.details).toEqual([['证书机构', 'ZeroSSL']])
	expect(JSON.stringify(apply)).not.toContain('hidden')
	expect(deploy).toEqual([])
})

it('遍历并行分支、执行结果分支与汇合后的部署节点', () => {
	const deploy = (siteName: string) => ({ type: 'deploy', config: { provider: 'btpanel-site', siteName } })
	const { apply, deploy: targets } = workflowSummary({
		type: 'branch',
		conditionNodes: [
			{ type: 'condition', childNode: deploy('a.cn,b.cn') },
			{ type: 'condition', childNode: {
				type: 'execute_result_branch',
				conditionNodes: [
					{ type: 'execute_result_condition', childNode: deploy('c.cn') },
					{ type: 'execute_result_condition', childNode: { type: 'apply', config: { domains: 'd.cn' } } },
				],
			} },
		],
		childNode: { type: 'plugin:example:action', childNode: deploy('e.cn') },
	})
	expect(targets.map(item => item.label)).toEqual(['a.cn', 'b.cn', 'c.cn', 'e.cn'].map(site => site + ' · 宝塔面板-网站'))
	expect(apply.map(item => item.label)).toEqual(['d.cn'])
})

it('私有 CA 只取通用名称和 DNS 名称，排除邮箱与 IP 列表', () => {
	const { apply } = workflowSummary({
		type: 'private_ca',
		config: {
			cn: 'a.cn', name: '内部 CA', valid_days: 90,
			san: JSON.stringify({ dns_names: ['a.cn', 'b.cn'], ip_addresses: ['127.0.0.1'], email_addresses: ['x@a.cn'] }),
		},
	})
	expect(apply.map(item => item.label)).toEqual(['a.cn', 'b.cn'])
	expect(apply[1]?.details).toContainEqual(['私有 CA', '内部 CA'])
})

it('兼容中文域名和通配符，忽略误填的 URL、邮件地址和无效的详情字段', () => {
	const { apply } = workflowSummary({
		type: 'apply',
		config: {
			domains: ['*.示例.中国', 'https://example.org/?token=hidden', 'hidden@example.org'],
			ca: 'https://example.org/?token=hidden', provider: 'token=hidden', algorithm: 'token=hidden',
		},
	})
	expect(apply).toEqual([{ label: '*.示例.中国', details: [] }])
})

it('空配置和损坏的工作流不影响其他行或后续节点', () => {
	for (const invalid of [undefined, null, '', '{', 'null', { type: 'apply' }, { type: 'deploy', config: {} }]) {
		expect(workflowSummary(invalid)).toEqual({ apply: [], deploy: [] })
	}
	const row = { type: 'private_ca', config: { san: '{' }, childNode: { type: 'apply', config: { domains: 'ok.cn' } } }
	expect(workflowSummary(row).apply.map(item => item.label)).toEqual(['ok.cn'])
})
