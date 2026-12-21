import { computed, ref, watch, type Ref } from 'vue'
import { useRoute } from 'vue-router'
import {
	NButton, NConfigProvider, NDrawer, NDrawerContent, NEllipsis, NFlex,
	NIcon, NLayoutHeader, NLayoutSider, NMenu, NText, NTooltip, useThemeVars,
} from 'naive-ui'
import { MenuFoldOutlined, MenuUnfoldOutlined } from '@vicons/antd'
import { useTheme } from '@baota/naive-ui/theme'
import { ModuleSlot } from '@/modules'
import { $t } from '@locales/index'
import type { LayoutControllerExposes, RouteName } from '@/types/layout'
import { useSections } from './SectionTabs'

export function useNavigation(layout: LayoutControllerExposes, isMobile: Ref<boolean>) {
	const { menuActive, menuItems, isCollapsed, toggleCollapse, updateMenuActive } = layout
	const { menu, section, settingsPage } = useSections(menuItems)
	const route = useRoute()
	const theme = useThemeVars()
	const { isDark } = useTheme()
	// 浅色导航保留 Naive UI 默认值，Gold 继承应用主题。模块插槽继续使用外层配置。
	const shellConfig = computed(() => ({
		abstract: true,
		clsPrefix: 'shell',
		themeOverrides: isDark.value ? undefined : null,
	}))

	// 抽屉的开关不写入桌面侧栏的折叠偏好。
	const drawerOpen = ref(false)
	const closeDrawer = () => { drawerOpen.value = false }
	watch([isMobile, () => route.fullPath], closeDrawer)

	function toggleNavigation() {
		if (isMobile.value) drawerOpen.value = !drawerOpen.value
		else toggleCollapse()
	}

	function renderBrand(collapsed: boolean) {
		const name = $t('t_1_1744164835667')
		return (
			<NFlex align="center" size="small" wrap={false} style={{ fontSize: theme.value.fontSizeLarge }}>
				<img src={isDark.value ? '/static/images/logo-dark.png' : '/static/images/logo.png'} width="24" height="24" alt={collapsed ? name : ''} />
				{!collapsed && <NText strong>{name}</NText>}
			</NFlex>
		)
	}

	function renderMenu(collapsed: boolean, collapsedWidth: number) {
		return (
			<NMenu
				value={section.value?.menu ?? menuActive.value} options={menu.value}
				collapsed={collapsed} collapsedWidth={collapsedWidth}
				onUpdateValue={key => {
					updateMenuActive(key as RouteName)
					closeDrawer()
				}}
			/>
		)
	}

	function renderSider(width: number, collapsedWidth: number) {
		const collapsed = isCollapsed.value
		return (
			<NConfigProvider {...shellConfig.value}>
				{isMobile.value ? (
					<NDrawer
						show={drawerOpen.value} placement="left" width="min(272px, 85vw)"
						onUpdateShow={show => { drawerOpen.value = show }}
					>
						<NDrawerContent closable bodyContentStyle={{ padding: 0 }}
							v-slots={{ header: () => renderBrand(false), default: () => renderMenu(false, collapsedWidth) }}
						/>
					</NDrawer>
				) : (
					<NLayoutSider bordered collapseMode="width" width={width} collapsedWidth={collapsedWidth} collapsed={collapsed}>
						<NFlex align="center" justify={collapsed ? 'center' : 'start'}
							style={{ height: 'var(--n-header-height)', paddingInline: collapsed ? 0 : '30px' }}
						>
							{renderBrand(collapsed)}
						</NFlex>
						{renderMenu(collapsed, collapsedWidth)}
					</NLayoutSider>
				)}
			</NConfigProvider>
		)
	}

	function renderHeader() {
		const expanded = isMobile.value ? drawerOpen.value : !isCollapsed.value
		const toggleLabel = $t(expanded ? 't_4_1744098802046' : 't_3_1744098802647')
		const title = section.value?.title ?? route.meta.title
		return (
			<NLayoutHeader bordered style={{ height: 'var(--n-header-height)' }}>
				<NFlex align="center" wrap={false} size="small" style={{ height: '100%', paddingInline: '12px', fontSize: theme.value.fontSize }}>
					<NConfigProvider {...shellConfig.value}>
						<NTooltip disabled={isMobile.value} v-slots={{
							trigger: () => (
								<NButton quaternary aria-label={toggleLabel} aria-expanded={expanded} onClick={toggleNavigation}
									v-slots={{ icon: () => <NIcon component={expanded ? MenuFoldOutlined : MenuUnfoldOutlined} /> }}
								/>
							),
							default: () => toggleLabel,
						}} />
						{typeof title === 'string' && <NEllipsis style={{ minWidth: 0 }}><NText>{title}</NText></NEllipsis>}
					</NConfigProvider>
					<ModuleSlot target="layout:header" />
				</NFlex>
			</NLayoutHeader>
		)
	}

	return { renderSider, renderHeader, section, settingsPage, shellConfig }
}
