import { Transition, type Component as ComponentType, h } from 'vue'
import { ModuleRouterView as RouterView } from '@/modules'
import AllinSslThemeProvider from '@/components/AllinSslThemeProvider'

export default defineComponent({
	name: 'App',
	setup() {
		return () => (
			<AllinSslThemeProvider>
				<RouterView>
					{({ Component }: { Component: ComponentType }) => (
						<Transition mode="out-in" css={false}>
							{Component && h(Component)}
						</Transition>
					)}
				</RouterView>
			</AllinSslThemeProvider>
		)
	},
})
