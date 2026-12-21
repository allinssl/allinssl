import type { GlobalThemeOverrides } from 'naive-ui'

export const tableTheme = { thFontWeight: '400' }
export const allinSslLightThemeOverrides: GlobalThemeOverrides = { DataTable: tableTheme }

const gold = '#E7BD77'
const onGold = '#211809'
const controlBorder = '#49494E'

// 让 Naive UI 由公共色派生组件的选中、悬停、边框和焦点色。
export const allinSslGoldThemeOverrides: GlobalThemeOverrides = {
	common: {
		borderRadius: '3px',
		primaryColor: gold,
		primaryColorHover: '#F3CF94',
		primaryColorPressed: '#D1A359',
		primaryColorSuppl: '#EAC383',
		successColor: '#65D5A2',
		successColorHover: '#87E3B9',
		successColorPressed: '#49BA8B',
		successColorSuppl: '#65D5A2',
		warningColor: '#FFAB68',
		warningColorHover: '#FFBE88',
		warningColorPressed: '#EB904B',
		warningColorSuppl: '#FFAB68',
		errorColor: '#FF838B',
		errorColorHover: '#FF9EA4',
		errorColorPressed: '#EE6871',
		errorColorSuppl: '#FF838B',
		infoColor: '#8FBFFF',
		infoColorHover: '#ACD0FF',
		infoColorPressed: '#71A7EF',
		infoColorSuppl: '#8FBFFF',
		textColorBase: '#F5F3EF',
		textColor1: '#F5F3EF',
		textColor2: '#DEDCD8',
		textColor3: '#B3B1AE',
		textColorDisabled: '#89888C',
		placeholderColor: '#A09FA3',
		iconColor: '#A8A7AB',
		iconColorHover: '#D9D7D3',
		iconColorPressed: '#BCBAB7',
		bodyColor: '#111113',
		cardColor: '#1B1B1E',
		tableColor: '#1B1B1E',
		tableHeaderColor: '#232326',
		tableColorHover: '#29292C',
		tableColorStriped: '#1F1F22',
		modalColor: '#202023',
		popoverColor: '#29292D',
		inputColor: '#1C1C20',
		actionColor: '#232326',
		hoverColor: 'rgba(255, 255, 255, 0.07)',
		pressedColor: 'rgba(255, 255, 255, 0.11)',
		borderColor: controlBorder,
		dividerColor: '#343438',
	},
	Input: { border: '1px solid ' + controlBorder },
	InternalSelection: { border: '1px solid ' + controlBorder },
	Tabs: {
		tabColorSegment: '#38332B',
		tabTextColorActiveSegment: gold,
		tabTextColorHoverSegment: '#F3CF94',
	},
	Button: {
		textColorPrimary: onGold,
		textColorHoverPrimary: onGold,
		textColorPressedPrimary: onGold,
		textColorFocusPrimary: onGold,
		textColorDisabledPrimary: onGold,
	},
	DataTable: tableTheme,
}

export const appOnPrimary = { defaultLight: '#fff', defaultDark: onGold }
