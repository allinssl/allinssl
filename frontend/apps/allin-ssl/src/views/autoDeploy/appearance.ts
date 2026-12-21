import { useModal } from '@baota/naive-ui/hooks'
import styles from './index.module.css'

// 独立挂载的弹窗沿用部署页面的局部样式，主题变量由全局提供。
export function useDeployModal(options: Parameters<typeof useModal>[0]) {
	const scopedOptions = { ...options, class: styles.surface }
	return useModal(scopedOptions)
}
