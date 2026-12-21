import { defineComponent, reactive, ref, type PropType } from 'vue'
import { useClipboard } from '@vueuse/core'
import { NAlert, NButton, NFlex, NForm, NFormItem, NInput, NModal, NText, useMessage, type FormInst, type InputInst } from 'naive-ui'
import { $t } from '@locales/index'
import type { CertItem, UploadCertParams } from '@/types/cert'
import { useStore } from '../useStore'

export type CertPanel =
	| { mode: 'upload' }
	| { mode: 'view', row: CertItem }
	| { mode: 'delete', ids: string[], domain?: string }

export default defineComponent({
	name: 'CertificateDialog',
	props: {
		show: Boolean,
		panel: { type: Object as PropType<CertPanel>, required: true },
	},
	emits: ['close', 'afterLeave', 'changed'],
	setup(props, { emit }) {
		const { uploadNewCert, deleteExistingCert } = useStore()
		const { copy } = useClipboard({ legacy: true })
		const message = useMessage()
		const { panel } = props
		const viewing = panel.mode === 'view'
		const deleting = panel.mode === 'delete'
		const title = viewing ? '查看证书信息' : deleting
			? (panel.domain ? '删除证书' : '批量删除证书')
			: $t('t_13_1745227838275')
		const form = reactive<UploadCertParams>({ cert: '', key: '' })
		const formRef = ref<FormInst>()
		const certInput = ref<InputInst>()
		const keyInput = ref<InputInst>()
		const busy = ref(false)
		const error = ref('')

		async function submit() {
			if (viewing || busy.value) return false
			error.value = ''
			if (!deleting) {
				if (!formRef.value) return false
				try {
					await formRef.value.validate()
				} catch {
					const firstInvalid = form.cert.trim() ? keyInput : certInput
					firstInvalid.value?.focus()
					return false
				}
			}

			busy.value = true
			try {
				const success = deleting
					? await deleteExistingCert(panel.ids.join(','), false)
					: await uploadNewCert({ ...form }, false)
				if (!success) {
					error.value = deleting ? '删除失败，请刷新列表后重试。' : '上传失败，请检查证书、私钥和服务状态后重试。'
					return false
				}
				message.success(deleting ? '删除成功' : '证书上传成功')
				emit('changed', deleting ? panel.ids : [])
				return true
			} finally {
				busy.value = false
			}
		}

		async function copyValue(value: string) {
			try {
				await copy(value)
				message.success('复制成功')
			} catch {
				message.error('复制失败，请手动选择并复制。')
			}
		}

		function field(name: keyof UploadCertParams) {
			const id = 'certificate-' + name
			const value = panel.mode === 'view' ? panel.row[name] : form[name]
			const label = $t(name === 'cert' ? 't_34_1745227839375' : 't_36_1745227838958')
			const hint = $t(name === 'cert' ? 't_35_1745227839208' : 't_37_1745227839669')
			const input = (
				<NInput
					ref={name === 'cert' ? certInput : keyInput}
					value={value} type="textarea" rows={6} readonly={viewing || busy.value}
					placeholder={viewing ? '' : hint}
					inputProps={{
						id, spellcheck: false, autocomplete: 'off', 'aria-required': !viewing,
						'aria-describedby': viewing ? undefined : id + '-error',
					}}
					onUpdateValue={value => { form[name] = value }}
				/>
			)
			if (viewing) return (
				<NFlex vertical size="small">
					<NFlex justify="space-between">
						<label for={id}>{label}</label>
						<NButton text type="primary" disabled={!value} aria-label={'复制' + label} onClick={() => copyValue(value)}>
							复制
						</NButton>
					</NFlex>
					{input}
				</NFlex>
			)
			return (
				<NFormItem label={label} labelProps={{ for: id }} path={name}
					rule={{
						required: true, whitespace: true, trigger: 'input', message: hint,
						renderMessage: () => <span id={id + '-error'} role="alert">{hint}</span>,
					}}
				>
					{input}
				</NFormItem>
			)
		}

		const failure = () => error.value && <NAlert type="error"><span role="alert">{error.value}</span></NAlert>

		return () => {
			const modalProps = {
				show: props.show, 'aria-label': title, title, maskClosable: false,
				closable: !busy.value, closeOnEsc: !busy.value,
				onUpdateShow: (show: boolean) => { if (!show) emit('close') },
				onAfterLeave: () => emit('afterLeave'),
			}
			if (panel.mode === 'delete') return (
				<NModal
					{...modalProps} preset="dialog" type="warning" style={{ maxWidth: 'calc(100vw - 32px)' }}
					negativeText="取消" positiveText="确认删除" loading={busy.value}
					negativeButtonProps={{ disabled: busy.value }} positiveButtonProps={{ type: 'error' }}
					onPositiveClick={submit}
				>
					<NFlex vertical style={{ overflowWrap: 'anywhere' }}>
						<NText>
							{panel.domain ? '确定要删除 ' + panel.domain + ' 的证书吗？' : '确定要删除选中的 ' + panel.ids.length + ' 个证书吗？'}
							此操作不可恢复。
						</NText>
						{failure()}
					</NFlex>
				</NModal>
			)
			return (
				<NModal
					{...modalProps} preset="card"
					style={{ width: '600px', maxWidth: 'calc(100vw - 32px)', maxHeight: 'calc(100dvh - 32px)' }}
					contentStyle={{ overflowY: 'auto', minHeight: 0 }}
					v-slots={{
						default: () => panel.mode === 'view' ? (
							<NFlex vertical>
								<NText style={{ overflowWrap: 'anywhere' }}>{panel.row.domains}</NText>
								{field('cert')}
								{field('key')}
							</NFlex>
						) : (
							<NForm ref={formRef} model={form} labelPlacement="top">
								{field('cert')}
								{field('key')}
								{failure()}
							</NForm>
						),
						footer: () => (
							<NFlex justify="end">
								<NButton disabled={busy.value} onClick={() => emit('close')}>{viewing ? '关闭' : $t('t_4_1744870861589')}</NButton>
								{!viewing && <NButton type="primary" loading={busy.value} onClick={async () => { if (await submit()) emit('close') }}>
									{$t('t_13_1745227838275')}
								</NButton>}
							</NFlex>
						),
					}}
				/>
			)
		}
	},
})
