import styles from './index.module.css'

// 仅验证通过时显示带对勾的印章。
export default function CertificateArt({ valid }: { valid: boolean }) {
	return (
		<>
			<svg class={styles.engraving} viewBox="0 0 208 150" preserveAspectRatio="none" aria-hidden="true">
				<defs>
					<linearGradient id="monitor-art-fade"><stop stop-color="var(--art-fade-start)"/><stop offset="1" stop-color="var(--art-fade-end)"/></linearGradient>
					<pattern id="monitor-art-fine" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(27)"><path d="M0 0V4" stroke="var(--art-pattern)" stroke-width=".7"/></pattern>
				</defs>
				<path fill="url(#monitor-art-fine)" d="M0 0h162q-41 38-42 76t-45 74H0Z"/>
				<g fill="none" stroke="url(#monitor-art-fade)" stroke-width=".75">
					{Array.from({ length: 21 }, (_, i) => (
						<path key={i} d={`M-12 ${57 + i * 4.9} C ${33 + i * 3} ${59 + i * 5.6} ${96 + i * 2.3} ${128 - i * 6.5} ${100 + i * 5.4} -15`} />
					))}
				</g>
			</svg>
			<svg class={[styles.art, !valid && styles.unverified]} viewBox="0 0 112 106" aria-hidden="true">
				<defs>
					<linearGradient id="monitor-art-page" x1="0" y1="0" x2=".7" y2="1">
						<stop stop-color="var(--art-page-start)"/><stop offset="1" stop-color="var(--art-page-end)"/>
					</linearGradient>
					<linearGradient id="monitor-art-seal" x1=".15" y1="0" x2=".8" y2="1">
						<stop stop-color="var(--art-seal-start)"/><stop offset="1" stop-color="var(--art-seal-end)"/>
					</linearGradient>
				</defs>
				<g transform="rotate(-9 50 51)">
					<rect x="13" y="16" width="63" height="81" rx="4" fill="var(--art-back)" stroke="var(--art-back-edge)"/>
					<rect x="18" y="21" width="53" height="71" rx="2" fill="none" stroke="var(--art-back-frame)"/>
				</g>
				<rect x="24" y="10" width="65" height="84" rx="4" fill="var(--art-shadow)" opacity=".55"/>
				<rect x="24" y="6" width="65" height="84" rx="4" fill="url(#monitor-art-page)" stroke="var(--art-edge)" stroke-width="1.25"/>
				<path d="M35 11h43a6 6 0 0 0 6 6v57a11 11 0 0 0-11 11H35a6 6 0 0 0-6-6V17a6 6 0 0 0 6-6Z" fill="none" stroke="var(--art-frame)"/>
				<g stroke-linecap="round">
					<path d="M40 25h32" stroke="var(--art-heading)" stroke-width="3"/>
					<path d="M35 36h42m-42 6h38m-38 6h24m-24 7h20" stroke="var(--art-lines)" stroke-width="2"/>
					<path d="M35 74q10-15 6-1t7-4q-3 6 5 2" stroke="var(--art-signature)" stroke-width="1.4" fill="none"/>
				</g>
				{valid && (
					<g>
						<path d="M66 74 60 99l10-5 6 9 5-24M90 74l10 22-11-3-5 10-6-24" fill="var(--art-ribbon)"/>
						<path d="m70 82-3 11m19-11 4 9" stroke="var(--art-ribbon-line)" stroke-width="1.4"/>
						<path d="m79 45 5 3 6-.2 3 5.3 5 2.7-.3 6.1 3 5.1-3 5 .3 6.1-5 2.8-3 5.1-6-.1-5 3-5-3-6 .1-3-5.1-5-2.8.3-6.1-3-5 3-5.1-.3-6.1 5-2.7 3-5.3 6 .2Z" fill="url(#monitor-art-seal)" stroke="var(--art-seal-edge)" stroke-width="1.7"/>
						<circle cx="79" cy="67" r="15" fill="none" stroke="var(--art-seal-ring)" stroke-width="1"/>
						<path d="m71 67 5 5 10-11" stroke="var(--app-on-primary)" stroke-width="3.3" stroke-linejoin="round" stroke-linecap="round" fill="none"/>
					</g>
				)}
			</svg>
		</>
	)
}
