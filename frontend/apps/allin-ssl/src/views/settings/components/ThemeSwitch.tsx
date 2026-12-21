import { defineComponent } from 'vue'
import { NIcon, NRadioButton, NRadioGroup, NText, NTooltip } from 'naive-ui'
import { DesktopOutline, MoonOutline, SunnyOutline } from '@vicons/ionicons5'
import { useTheme } from '@baota/naive-ui/theme'

const options = [
	{ value: 'defaultLight', label: '浅色', icon: SunnyOutline },
	{ value: 'defaultDark', label: 'Gold', icon: MoonOutline },
	{ value: 'system', label: '跟随系统', icon: DesktopOutline },
] as const

export default defineComponent({
	name: 'ThemeSwitch',
	setup() {
		const { themePreference } = useTheme()
		return () => (
			<div class="flex items-center gap-[12px] mb-[2rem]" role="radiogroup" aria-label="主题色">
				<NText>主题色</NText>
				<NRadioGroup name="theme" v-model:value={themePreference.value}>
					{options.map(({ value, label, icon }) => (
						<NRadioButton key={value} value={value} class="w-[46px]">
							<span class="sr-only">{label}</span>
							<NTooltip placement="bottom" v-slots={{
								trigger: () => (
									<span class="absolute inset-0 flex items-center justify-center">
										<NIcon size={16} component={icon} />
									</span>
								),
								default: () => label,
							}} />
						</NRadioButton>
					))}
				</NRadioGroup>
			</div>
		)
	},
})
