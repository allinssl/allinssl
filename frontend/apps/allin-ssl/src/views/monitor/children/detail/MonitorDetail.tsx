import { computed, defineComponent, nextTick, ref, watch, type PropType } from 'vue'
import { useElementSize } from '@vueuse/core'
import { useThemeCssVar } from '@baota/naive-ui/theme'
import {
	ArrowLeft, ArrowUpRight, ChevronDown, CircleCheck, CircleX, Clock, FileCertificate, History, Link,
} from '@vicons/tabler'
import {
	NAlert, NButton, NCard, NCollapseTransition, NEmpty, NFlex, NIcon, NProgress, NSkeleton, NTag,
} from 'naive-ui'
import type { MonitorDetailInfo } from '@/types/monitor'
import CertificateArt from './CertificateArt'
import CertificateChain from './CertificateChain'
import { certificateChain, monitorStatus, validityPeriod } from './presentation'
import styles from './index.module.css'

const sections = {
	certificate: { title: '证书信息', icon: FileCertificate },
	chain: { title: '证书链', icon: Link },
	errors: { title: '错误记录', icon: History },
}
type Section = keyof typeof sections

function overview(detail: MonitorDetailInfo) {
	const status = monitorStatus(detail)
	const valid = status.type === 'success'
	const period = validityPeriod(detail)
	const { value, percent } = period
	const color = period.type === 'default' ? 'var(--n-text-color-3)' : `var(--n-${period.type}-color)`

	return (
		<NCard contentClass={styles.cover} contentStyle={{ padding: 'var(--cover-padding)' }}>
			<div class={styles.identity}>
				<CertificateArt valid={valid} />
				<div class={styles.subject}>
					<NFlex align="center">
						<h1>
							{detail.target ? (
								<a href={`https://${detail.target}`} target="_blank" rel="noopener noreferrer">
									{detail.target}<NIcon size={15} component={ArrowUpRight} />
								</a>
							) : detail.name || '证书详情'}
						</h1>
						<NTag size="small" type={status.type}>
							<NFlex align="center" size={4} wrap={false}>
								<NIcon size={14} component={valid ? CircleCheck : status.type === 'error' ? CircleX : Clock} />
								{status.text}
							</NFlex>
						</NTag>
					</NFlex>
					<div class={styles.meta}>
						<span><span>监控名称</span>{detail.name || '-'}</span>
						<span><span>协议</span>{detail.monitor_type?.toUpperCase() || '-'}</span>
					</div>
				</div>
			</div>
			<div class={styles.validity} style={{ '--period-color': color }}>
				<div class={styles.count}>
					<span>{period.label}</span>
					{value === null ? <span>暂无数据</span> : (
						<span>
							{value === 0 && percent !== null ? <>不足 <strong>1</strong></> : <strong>{value}</strong>} 天
						</span>
					)}
				</div>
				{percent !== null && (
					<>
						<div class={styles.track}>
							<NProgress
								type="line" percentage={percent} height={5} showIndicator={false}
								color={color} railColor="var(--n-divider-color)" aria-label="上次检测时已过的证书有效期"
							/>
							<span class={styles.marker} style={{ left: `clamp(7px, ${percent}%, 100% - 7px)` }} />
						</div>
						<div class={styles.dates}><time>{period.start}</time><time>{period.end}</time></div>
					</>
				)}
			</div>
		</NCard>
	)
}

function certificateInfo(detail: MonitorDetailInfo) {
	const { common_name, ca, not_before, not_after, sans, tls_version } = detail
	const names = sans?.split(',').map(name => name.trim()).filter(Boolean)
	return (
		<>
			{detail.verify_error && (
				<NAlert type={detail.valid === 1 ? 'warning' : 'error'} class={styles.message}>
					{detail.verify_error}
				</NAlert>
			)}
			{common_name || ca || not_before || not_after || names?.length || tls_version ? (
				<dl class={styles.fields}>
					<dt>通用名称 (CN)</dt><dd>{common_name || '-'}</dd>
					<dt>主题备用名称 (SAN)</dt>
					<dd class={styles.names}>
						{names?.length ? names.map((name, i) => <NTag size="small" key={i}>{name}</NTag>) : '-'}
					</dd>
					<dt>证书颁发机构</dt><dd>{ca || '-'}</dd>
					<dt>生效时间</dt><dd>{not_before || '-'}</dd>
					<dt>到期时间</dt><dd>{not_after || '-'}</dd>
					{tls_version && <><dt>支持的 TLS 版本</dt><dd>{tls_version}</dd></>}
				</dl>
			) : <NEmpty description="暂未获取到证书信息" />}
		</>
	)
}

export default defineComponent({
	name: 'MonitorDetail',
	props: {
		detail: Object as PropType<MonitorDetailInfo | null>,
		loading: Boolean,
		onBack: { type: Function as PropType<() => void>, required: true },
	},
	setup(props, { slots }) {
		const theme = useThemeCssVar([
			'fontFamily', 'fontSize', 'textColor1', 'textColor2', 'textColor3',
			'primaryColor', 'primaryColorPressed', 'successColor', 'warningColor', 'errorColor',
			'dividerColor', 'borderColor', 'cardColor', 'bodyColor',
		])
		const container = ref<HTMLElement>()
		const { width } = useElementSize(container)
		const chain = computed(() => certificateChain(props.detail?.cert_chain))
		const active = ref<Section>('certificate')
		const open = ref({ certificate: true, chain: true, errors: false })
		watch(() => props.detail, detail => {
			active.value = 'certificate'
			open.value = { certificate: true, chain: true, errors: Boolean(detail?.err_count || detail?.valid === -1) }
		}, { immediate: true })

		async function navigate(key: Section) {
			open.value[key] = true
			active.value = key
			await nextTick()
			const heading = container.value?.querySelector<HTMLButtonElement>(`#monitor-heading-${key}`)
			heading?.focus({ preventScroll: true })
			heading?.scrollIntoView({ block: 'start' })
		}

		function report(detail: MonitorDetailInfo) {
			const keys: Section[] = chain.value ? ['certificate', 'chain', 'errors'] : ['certificate', 'errors']
			const summaries = {
				certificate: '',
				chain: `共 ${chain.value?.nodes.length} 张`,
				errors: detail.err_count != null ? `近 7 天 ${detail.err_count} 次` : '',
			}
			return (
				<>
					{overview(detail)}
					<div class={styles.report}>
						<nav class={styles.directory} aria-label="报告目录">
							<h2>报告目录</h2>
							{keys.map(key => (
								<button
									key={key} type="button" aria-controls={`monitor-panel-${key}`}
									aria-current={active.value === key ? 'location' : undefined}
									onClick={() => navigate(key)}
								>
									{sections[key].title}
								</button>
							))}
						</nav>
						<NCard class={styles.paper} contentStyle={{ padding: '0 var(--paper-padding)' }}>
							{keys.map(key => (
								<section key={key} class={styles.section} aria-labelledby={`monitor-heading-${key}`}>
									<h2>
										<button
											class={styles.sectionToggle}
											type="button" id={`monitor-heading-${key}`} aria-expanded={open.value[key]}
											aria-controls={`monitor-panel-${key}`}
											onClick={() => {
												active.value = key
												open.value[key] = !open.value[key]
											}}
										>
											<NIcon size={18} component={sections[key].icon} />
											{sections[key].title}
											<span class={styles.summary}>{summaries[key]}</span>
											<NIcon size={16} component={ChevronDown} />
										</button>
									</h2>
									<div id={`monitor-panel-${key}`}>
										<NCollapseTransition show={open.value[key]} displayDirective="show">
											<div class={styles.panel}>
												{key === 'certificate' && certificateInfo(detail)}
												{key === 'chain' && chain.value && <CertificateChain chain={chain.value} compact={width.value <= 610} />}
												{key === 'errors' && slots.default?.({ compact: width.value < 600 })}
											</div>
										</NCollapseTransition>
									</div>
								</section>
							))}
						</NCard>
					</div>
				</>
			)
		}

		return () => (
			<article ref={container} class={styles.detail} style={theme.value} aria-label="证书详情">
				<NFlex align="center" justify="space-between" class={styles.toolbar}>
					<NButton onClick={props.onBack} renderIcon={() => <NIcon component={ArrowLeft} />}>
						返回监控列表
					</NButton>
					{props.detail && (
						<div class={styles.checked}>
							<NIcon component={Clock} size={14} />上次检测 <time>{props.detail.last_time || '-'}</time>
						</div>
					)}
				</NFlex>
				{props.loading
					? <NCard><NSkeleton text repeat={5} /></NCard>
					: props.detail ? report(props.detail) : <NCard><NEmpty description="未找到监控详情数据" /></NCard>}
			</article>
		)
	},
})
