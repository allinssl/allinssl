// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { createApp, createSSRApp, nextTick, reactive } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { regionField } from './index'

it.each([
	['aliyun-oss', 'cn-hangzhou', '杭州', 'OSS 存储桶', 'help.aliyun.com/zh/oss/'],
	['tencentcloud-cos', 'ap-shanghai', '上海', 'COS 存储桶', 'cloud.tencent.com/document/product/436/6224'],
	['aliyun-waf', 'ap-southeast-1', '新加坡', 'WAF 实例', 'help.aliyun.com/zh/waf/'],
	['volcengine-cdn', 'cn-north-1', '推荐', 'CDN 接口签名', 'docs.volcengine.com/docs/information-delivery-network/'],
	['volcengine-dcdn', 'cn-beijing', '北京', 'DCDN 接口签名', 'docs.volcengine.com/docs/station-wide-acceleration/'],
	['aws', 'cn-northwest-1', '宁夏', 'Route 53', 'docs.aws.amazon.com/zh_cn/general/latest/gr/r53.html'],
] as const)('%s 回显区域名称和代码，显示对应提示和官方文档', async (provider, region, name, hint, url) => {
	const field = regionField(provider, { region })
	const html = await renderToString(createSSRApp({ render: field.render }))
	expect(html).toContain(name)
	expect(html).toContain(`value="${region}"`)
	expect(html).toContain('请选择或手动输入区域代码')
	expect(html).toContain(hint)
	expect(html).toContain(`href="https://${url}`)
	expect(html).toContain('官方文档')
})

it.each(['volcengine-cdn', 'volcengine-dcdn'] as const)('%s 支持手填、按城市搜索并改选地域', async (provider) => {
	// jsdom 不提供下拉菜单虚拟列表使用的浏览器接口。
	vi.stubGlobal('matchMedia', () => ({ matches: false }))
	const scrollTo = HTMLElement.prototype.scrollTo
	HTMLElement.prototype.scrollTo = vi.fn()
	const model = reactive({ region: '' })
	const field = regionField(provider, model)
	const root = document.body.appendChild(document.createElement('div'))
	const app = createApp({ render: field.render })
	app.mount(root)
	try {
		const input = root.querySelector('input')!
		input.focus()
		await nextTick()
		input.value = ' cn-custom-1 '
		input.dispatchEvent(new Event('input', { bubbles: true }))
		input.blur()
		await nextTick()
		expect(model.region).toBe('cn-custom-1')
		expect(input.value).toBe('cn-custom-1')

		for (const [city, code] of [
			['北京', 'cn-beijing'], ['上海', 'cn-shanghai'], ['广州', 'cn-guangzhou'],
			['香港', 'cn-hongkong'], ['柔佛', 'ap-southeast-1'], ['雅加达', 'ap-southeast-3'],
		] as const) {
			input.focus()
			input.value = city
			input.dispatchEvent(new Event('input', { bubbles: true }))
			await nextTick()
			input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
			await nextTick()
			expect(model.region).toBe(code)
			expect(input.value).toBe(code)
		}
	} finally {
		app.unmount()
		root.remove()
		HTMLElement.prototype.scrollTo = scrollTo
		vi.unstubAllGlobals()
	}
})

it('保留已保存但不在选项中的地域代码', async () => {
	const model = { region: 'cn-hzjbp-a' }
	const field = regionField('aliyun-oss', model, 'params.region')
	expect(await renderToString(createSSRApp({ render: field.render }))).toContain('cn-hzjbp-a')
	expect(model.region).toBe('cn-hzjbp-a')
})
