import { cloneVNode, defineComponent, KeepAlive, onMounted, watch, type VNode } from 'vue'
import { NConfigProvider, NLayout, NLayoutContent } from 'naive-ui'
import { useMediaQuery } from '@vueuse/core'
import { useThemeCssVar } from '@baota/naive-ui/theme'
import { ModuleRouterView as RouterView } from '@/modules'
import { useController } from './useController'
import { useNavigation } from './useNavigation'
import { SectionTabs } from './SectionTabs'
import styles from './index.module.css'

export default defineComponent({
	name: 'LayoutView',
	setup() {
		const controller = useController()
		const { isCollapsed } = controller
		const isMobile = useMediaQuery('(max-width: 768px)')
		const isNarrowScreen = useMediaQuery('(max-width: 1100px)')
		const { renderSider, renderHeader, section, settingsPage, shellConfig } = useNavigation(controller, isMobile)
		const cssVars = useThemeCssVar([
			'bodyColor', 'borderColor', 'textColorBase', 'textColor1', 'textColor2', 'textColor3', 'actionColor',
		])

		onMounted(() => {
			if (isMobile.value || isNarrowScreen.value) isCollapsed.value = true
		})

		watch(isNarrowScreen, narrow => {
			if (!isMobile.value) isCollapsed.value = narrow
		})

		return () => (
			<NLayout hasSider style={cssVars.value}>
				{renderSider(200, 60)}
				<NLayout>
					{renderHeader()}
					<NLayoutContent
						contentClass={section.value ? styles.sectionContent : undefined}
						class={isNarrowScreen.value ? 'p-2 sm:p-3' : undefined}
						style={{ height: 'calc(100% - var(--n-header-height))' }}
					>
						{section.value && (
							<NConfigProvider {...shellConfig.value}>
								<SectionTabs section={section.value} />
							</NConfigProvider>
						)}
						<RouterView>
							{/* 只在设置组内缓存表单，进出分组时直接切换视图，避免过渡回调访问已卸载的节点。 */}
							{({ Component }: { Component?: VNode }) =>
								settingsPage.value && Component ? (
									<KeepAlive include="ModuleContent">
										{cloneVNode(Component, { key: settingsPage.value })}
									</KeepAlive>
								) : Component
							}
						</RouterView>
					</NLayoutContent>
				</NLayout>

			</NLayout>
		)
	},
})
