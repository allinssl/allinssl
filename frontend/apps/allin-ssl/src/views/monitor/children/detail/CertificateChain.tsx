import { FileCertificate, Files, ShieldCheck } from '@vicons/tabler'
import { NIcon, NText, NTree } from 'naive-ui'
import type { certificateChain } from './presentation'
import styles from './index.module.css'

const icons = { 终端证书: FileCertificate, 中间证书: Files, 根证书: ShieldCheck }
type Chain = NonNullable<ReturnType<typeof certificateChain>>

export default function CertificateChain({ chain, compact }: { chain: Chain, compact: boolean }) {
	// 多条路径不能串成一条签发关系，保留后端返回的分支层级。
	if (chain.tree) return (
		<NTree
			data={chain.tree} defaultExpandAll showLine selectable={false}
			renderLabel={({ option }) => <><NText depth={3}>{String(option.role)}　</NText>{option.label}</>}
		/>
	)
	return (
		<ol class={[styles.path, (compact || chain.nodes.length > 4) && styles.longPath]}>
			{chain.nodes.map(node => (
				<li key={node.key}>
					<span class={styles.stamp}><NIcon component={icons[node.role]} size={19} /></span>
					<div>
						<div class={styles.role}>{node.role}</div>
						{node.label}
					</div>
				</li>
			))}
		</ol>
	)
}
