import { ref } from 'vue'
import { NAutoComplete, NFormItem, NIcon } from 'naive-ui'
import { ChevronDown } from '@vicons/ionicons5'
import { $t, locale } from '@locales/index'

// 火山引擎公共地域 ID，CDN 的推荐签名值单独列出。
// https://docs.volcengine.com/docs/ecs/regions-and-availability-zones?lang=zh
const volcengineRegions = {
	'cn-beijing': '华北2（北京）',
	'cn-shanghai': '华东2（上海）',
	'cn-guangzhou': '华南1（广州）',
	'cn-hongkong': '中国香港',
	'ap-southeast-1': '亚太东南（柔佛）',
	'ap-southeast-3': '亚太东南（雅加达）',
}

const services = {
	'aliyun-oss': {
		hint: 't_region_oss',
		url: 'https://help.aliyun.com/zh/oss/user-guide/regions-and-endpoints',
		regions: {
			'cn-hangzhou': '华东1（杭州）',
			'cn-shanghai': '华东2（上海）',
			'cn-wuhan-lr': '华中1（武汉-本地地域）',
			'cn-qingdao': '华北1（青岛）',
			'cn-beijing': '华北2（北京）',
			'cn-zhangjiakou': '华北3（张家口）',
			'cn-huhehaote': '华北5（呼和浩特）',
			'cn-wulanchabu': '华北6（乌兰察布）',
			'cn-shenzhen': '华南1（深圳）',
			'cn-heyuan': '华南2（河源）',
			'cn-guangzhou': '华南3（广州）',
			'cn-chengdu': '西南1（成都）',
			'cn-zhongwei': '西北2（中卫）',
			'cn-hongkong': '中国香港',
			'rg-china-mainland': '中国内地（无地域属性）',
			'ap-northeast-1': '日本（东京）',
			'ap-northeast-2': '韩国（首尔）',
			'ap-southeast-1': '新加坡',
			'ap-southeast-3': '马来西亚（吉隆坡）',
			'ap-southeast-5': '印度尼西亚（雅加达）',
			'ap-southeast-6': '菲律宾（马尼拉）',
			'ap-southeast-7': '泰国（曼谷）',
			'ap-southeast-8': '马来西亚（柔佛州）',
			'sa-east-1': '巴西（圣保罗）',
			'eu-central-1': '德国（法兰克福）',
			'eu-west-1': '英国（伦敦）',
			'us-west-1': '美国（硅谷）',
			'us-east-1': '美国（弗吉尼亚）',
			'na-south-1': '墨西哥',
			'eu-west-2': '法国（巴黎）',
			'eu-west-3': '荷兰（阿姆斯特丹）',
			'me-east-1': '阿联酋（迪拜）',
			// 杭州金融云使用部署客户端识别的内网标识。
			'cn-hzjbp': '杭州金融云（内网）',
			'cn-shanghai-finance-1': '上海金融云（内网）',
			'cn-shenzhen-finance-1': '深圳金融云（内网）',
			'cn-beijing-finance-1': '北京金融云（内网）',
			'cn-north-2-gov-1': '华北2 阿里政务云1（内网）',
		},
	},
	'tencentcloud-cos': {
		hint: 't_region_cos',
		url: 'https://cloud.tencent.com/document/product/436/6224',
		regions: {
			'ap-beijing': '北京',
			'ap-nanjing': '南京',
			'ap-shanghai': '上海',
			'ap-guangzhou': '广州',
			'ap-chengdu': '成都',
			'ap-chongqing': '重庆',
			'ap-beijing-1': '北京一区（已售罄）',
			'ap-shenzhen-fsi': '深圳金融',
			'ap-shanghai-fsi': '上海金融',
			'ap-beijing-fsi': '北京金融',
			'ap-hongkong': '中国香港',
			'ap-singapore': '新加坡',
			'ap-jakarta': '雅加达',
			'ap-seoul': '首尔',
			'ap-bangkok': '曼谷',
			'ap-tokyo': '东京',
			'ap-osaka': '大阪',
			'me-saudi-arabia': '利雅得',
			'na-siliconvalley': '硅谷（美西）',
			'na-ashburn': '弗吉尼亚（美东，已售罄）',
			'sa-saopaulo': '圣保罗',
			'eu-frankfurt': '法兰克福',
		},
	},
	'aliyun-waf': {
		hint: 't_region_waf',
		url: 'https://help.aliyun.com/zh/waf/web-application-firewall-3-0/developer-reference/api-waf-openapi-2021-10-01-describeinstance',
		regions: { 'cn-hangzhou': '中国内地（杭州）', 'ap-southeast-1': '非中国内地（新加坡）' },
	},
	'volcengine-cdn': {
		hint: 't_region_cdn',
		url: 'https://docs.volcengine.com/docs/information-delivery-network/calling-method?lang=zh',
		regions: { 'cn-north-1': 'CDN 签名区域（推荐）', ...volcengineRegions },
	},
	'volcengine-dcdn': {
		hint: 't_region_dcdn',
		url: 'https://docs.volcengine.com/docs/station-wide-acceleration/api-calling-method?lang=zh',
		regions: volcengineRegions,
	},
	aws: {
		hint: 't_region_route53',
		url: 'https://docs.aws.amazon.com/zh_cn/general/latest/gr/r53.html',
		regions: { 'us-east-1': 'AWS 全球（弗吉尼亚北部）', 'cn-northwest-1': 'AWS 中国（宁夏）' },
	},
}

export function regionField(provider: keyof typeof services, model: { region?: string | null }, path = 'region') {
	const { regions, hint, url } = services[provider]
	const search = ref('')
	const showName = locale.value.startsWith('zh')
	// 自动完成会将 label 填入输入框，地域名称只用于展示和搜索。
	const options = Object.entries(regions).map(([value, name]) => ({
		label: value,
		value,
		name: showName ? name : '',
		text: showName ? `${name} · ${value}` : value,
	}))
	const label = $t('t_7_1747280808936')
	const hintId = `${provider}-region-hint`
	return {
		type: 'custom' as const,
		render: () => (
			<NFormItem label={label} path={path} rulePath={path === 'params.region' ? 'region' : path}>
				<div class="w-full min-w-0">
					<NAutoComplete
						blurAfterSelect
						clearable
						getShow={() => true}
						placeholder={$t('t_25_1745735766651')}
						options={options.filter(({ text }) => text.toLowerCase().includes(search.value))}
						renderLabel={(option: { text: string }) => option.text}
						value={model.region ?? ''}
						onFocus={() => (search.value = '')}
						onUpdateValue={(value) => {
							model.region = value?.trim() || null
							search.value = model.region?.toLowerCase() || ''
						}}
						inputProps={{ 'aria-label': label, 'aria-describedby': hintId }}
						v-slots={{
							suffix: () => (
								<span
									class="flex cursor-pointer items-center gap-2 text-[color:var(--form-hint)]"
									onMousedown={() => (search.value = '')}
								>
									{options.find(({ value }) => value === model.region)?.name}
									<NIcon size={14} component={ChevronDown} />
								</span>
							),
						}}
					/>
					<div id={hintId} class="mt-2 text-[1.2rem] leading-[1.8rem] text-[color:var(--form-hint)]">
						{$t(hint)}
						<a
							class="ml-2 whitespace-nowrap text-[color:var(--form-more-color)] underline"
							href={url}
							target="_blank"
							rel="noopener noreferrer"
						>
							{$t('t_region_docs')}
						</a>
					</div>
				</div>
			</NFormItem>
		),
	}
}
