import { defineComponent, watchEffect } from 'vue'
import { NConfigProvider, NDialogProvider, NMessageProvider, NModalProvider, NNotificationProvider, zhCN, dateZhCN } from 'naive-ui'
import { useI18n } from 'vue-i18n'
import { useTheme, setProjectThemes } from '@baota/naive-ui/theme'
import { useNaiveI18nSync } from '@baota/naive-ui/i18n'
import { allinSslGoldThemeOverrides, allinSslLightThemeOverrides, appOnPrimary } from '@config/theme'

setProjectThemes({
	defaultLight: allinSslLightThemeOverrides,
	defaultDark: allinSslGoldThemeOverrides,
})

export default defineComponent({
	name: 'AllinSslThemeProvider',
	setup(_, { slots }) {
		const { locale } = useI18n()
		const { naiveLocale, naiveDateLocale } = useNaiveI18nSync(locale)
		const { theme, themeOverrides, isDark } = useTheme()

		// 挂到根节点，让传送到 body 的表单和弹窗也能使用同一组颜色。
		watchEffect(() => {
			const colors = { ...theme.value.common, ...themeOverrides.value.common }
			const palette = {
				primary: colors.primaryColor,
				'on-primary': isDark.value ? appOnPrimary.defaultDark : appOnPrimary.defaultLight,
				bg: colors.bodyColor,
				card: colors.cardColor,
				surface: colors.actionColor,
				hover: colors.hoverColor,
				border: colors.borderColor,
				divider: colors.dividerColor,
				'text-1': colors.textColor1,
				'text-2': colors.textColor2,
				'text-3': colors.textColor3,
				success: colors.successColor,
				warning: colors.warningColor,
				error: colors.errorColor,
				info: colors.infoColor,
			}
			for (const [name, value] of Object.entries(palette)) {
				document.documentElement.style.setProperty('--app-' + name, value)
			}
		})

		return () => (
			<NConfigProvider
				theme={theme.value}
				theme-overrides={themeOverrides.value}
				locale={naiveLocale.value || zhCN}
				date-locale={naiveDateLocale.value || dateZhCN}
			>
				<NDialogProvider>
					<NMessageProvider>
						<NNotificationProvider>
							<NModalProvider>{slots.default?.()}</NModalProvider>
						</NNotificationProvider>
					</NMessageProvider>
				</NDialogProvider>
			</NConfigProvider>
		)
	},
})
