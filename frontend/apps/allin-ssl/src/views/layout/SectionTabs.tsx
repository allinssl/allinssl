import { computed, defineComponent, provide, type PropType, type Ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { NTab, NTabs, type MenuOption } from 'naive-ui'
import { hasModuleNavigationOverride } from '@/modules'
import { $t } from '@locales/index'
import { settingsSections, settingsTabKey, type SettingsTab } from '../settings/sections'

const [general, notification, about] = settingsSections
const settingsTabs = [general, notification, { key: 'plugins', title: '插件管理' }, about] as const
const caTabs = [
	{ key: 'privateCaManage', title: 'CA管理' },
	{ key: 'privateCaCert', title: '私有证书' },
] as const

type Section =
	| { menu: 'settings'; title: string; active: SettingsTab; tabs: typeof settingsTabs }
	| { menu: 'privateCaManage'; title: string; active: typeof caTabs[number]['key']; tabs: typeof caTabs }

export function useSections(menuItems: Ref<MenuOption[]>) {
	const route = useRoute()
	const groupSettings = computed(() => !hasModuleNavigationOverride(['settings', 'plugins']))
	const groupCa = computed(() => !hasModuleNavigationOverride(['privateCa', ...caTabs.map(tab => tab.key)]))
	const settingsPage = computed(() => groupSettings.value && (route.name === 'settings' || route.name === 'plugins')
		? route.name : undefined)

	const menu = computed(() => menuItems.value
		.filter(item => item.key !== 'plugins' || !groupSettings.value)
		.map(item => item.key === 'privateCa' && groupCa.value
			? { ...item, key: 'privateCaManage', children: undefined, label: () => <RouterLink to={{ name: 'privateCaManage' }}>私有CA</RouterLink> }
			: item))

	const section = computed<Section | undefined>(() => {
		const { name, query } = route
		if (settingsPage.value) {
			const active = name === 'plugins' ? 'plugins' : settingsSections.find(tab => tab.key === query.tab)?.key ?? 'general'
			return { menu: 'settings', title: $t('t_6_1744258111153'), active, tabs: settingsTabs }
		}
		if (groupCa.value && (name === 'privateCaManage' || name === 'privateCaCert')) {
			return { menu: 'privateCaManage', title: '私有CA', active: name, tabs: caTabs }
		}
	})
	provide(settingsTabKey, computed(() => section.value?.menu === 'settings' ? section.value.active : undefined))
	return { menu, section, settingsPage }
}

export const SectionTabs = defineComponent({
	props: { section: { type: Object as PropType<Section>, required: true } },
	setup(props) {
		const router = useRouter()
		const route = useRoute()
		function target(key: string | number) {
			if (props.section.menu === 'privateCaManage' || key === 'plugins') {
				return { name: String(key) }
			}
			const query = route.name === 'settings' ? route.query : {}
			return { name: 'settings', query: { ...query, tab: key === 'general' ? undefined : key } }
		}

		return () => (
			<nav aria-label={props.section.title} class="px-6 pt-2">
				<NTabs key={props.section.menu} type="line" value={props.section.active} onUpdateValue={key => router.push(target(key))}>
					{props.section.tabs.map(tab => (
						<NTab key={tab.key} name={tab.key}>
							<RouterLink to={target(tab.key)} ariaCurrentValue={tab.key === props.section.active ? 'page' : 'false'}
								style={{ color: 'inherit', textDecoration: 'none' }} onClick={(event: MouseEvent) => event.stopPropagation()}>
								{tab.title}
							</RouterLink>
						</NTab>
					))}
				</NTabs>
			</nav>
		)
	},
})
