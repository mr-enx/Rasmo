import React from 'react'
import {
	Box,
	DefaultColorStyle,
	DefaultDashStyle,
	DefaultFillStyle,
	DefaultFontStyle,
	DefaultSizeStyle,
    DefaultTextAlignStyle,
    DefaultHorizontalAlignStyle,
    DefaultVerticalAlignStyle,
    GeoShapeGeoStyle,
    ArrowShapeKindStyle,
    ArrowShapeArrowheadStartStyle,
    ArrowShapeArrowheadEndStyle,
    LineShapeSplineStyle,
	TldrawUiButton,
	TldrawUiButtonIcon,
	TldrawUiContextualToolbar,
    TldrawUiSlider,
	track,
	useEditor,
	StyleProp,
    TldrawUiIcon,
    Vec
} from 'tldraw'
import { Popover as _Popover } from 'radix-ui'
import { useContainer } from '@tldraw/editor'
import { STYLES } from '@rasmo-tl/styles.mjs'
import { useAppTranslation } from '../../utils/i18n/app'

const COLORS = [
	{ value: 'black', color: 'var(--rasmo-status-black)' },
	{ value: 'grey', color: 'var(--rasmo-status-zinc)' },
	{ value: 'light-violet', color: 'var(--rasmo-status-violet)' },
	{ value: 'violet', color: 'var(--rasmo-status-violet)' },
	{ value: 'blue', color: 'var(--rasmo-status-blue)' },
	{ value: 'light-blue', color: 'var(--rasmo-status-cyan)' },
	{ value: 'yellow', color: 'var(--rasmo-status-amber)' },
	{ value: 'orange', color: 'var(--rasmo-status-orange)' },
	{ value: 'green', color: 'var(--rasmo-status-emerald)' },
	{ value: 'light-green', color: 'var(--rasmo-status-lime)' },
	{ value: 'red', color: 'var(--rasmo-status-red)' },
	{ value: 'light-red', color: 'var(--rasmo-status-rose)' },
]

const SIZES = [
	{ value: 's', icon: 'size-small' },
	{ value: 'm', icon: 'size-medium' },
	{ value: 'l', icon: 'size-large' },
	{ value: 'xl', icon: 'size-extra-large' },
]

const FILL_STYLES = [
	{ value: 'none', icon: 'fill-none' },
	{ value: 'semi', icon: 'fill-semi' },
	{ value: 'solid', icon: 'fill-solid' },
	{ value: 'pattern', icon: 'fill-pattern' },
]

const DASH_STYLES = [
	{ value: 'draw', icon: 'dash-draw' },
	{ value: 'solid', icon: 'dash-solid' },
	{ value: 'dashed', icon: 'dash-dashed' },
	{ value: 'dotted', icon: 'dash-dotted' },
]

const FONT_STYLES = [
	{ value: 'draw', icon: 'font-draw' },
	{ value: 'sans', icon: 'font-sans' },
	{ value: 'serif', icon: 'font-serif' },
	{ value: 'mono', icon: 'font-mono' },
]

const OPACITIES = [
    { value: 0.25, label: '25%' },
    { value: 0.5, label: '50%' },
    { value: 0.75, label: '75%' },
    { value: 1, label: '100%' },
]

const FRAME_SIZES = [
    { key: 'A3', label: 'A3', w: 3520, h: 4960 },
    { key: 'A4', label: 'A4', w: 2480, h: 3520 },
    { key: 'A5', label: 'A5', w: 1760, h: 2480 },
    { key: 'screen', label: 'screen', w: 1920, h: 1080 },
    { key: 'mobile', label: 'mobile', w: 1080, h: 1920 },
]

export const ContextualToolbar = track(() => {
	const editor = useEditor()
    const container = useContainer()
    const { t } = useAppTranslation()
    const getMappedLabel = (map: Record<string, string>, value: string) => {
        const key = map[value]
        return key ? t(key) : value
    }
    const colorLabels: Record<string, string> = {
        'black': 'whiteboard.colors.black',
        'grey': 'whiteboard.colors.grey',
        'light-violet': 'whiteboard.colors.lightViolet',
        'violet': 'whiteboard.colors.violet',
        'blue': 'whiteboard.colors.blue',
        'light-blue': 'whiteboard.colors.lightBlue',
        'yellow': 'whiteboard.colors.yellow',
        'orange': 'whiteboard.colors.orange',
        'green': 'whiteboard.colors.green',
        'light-green': 'whiteboard.colors.lightGreen',
        'red': 'whiteboard.colors.red',
        'light-red': 'whiteboard.colors.lightRed',
    }
    const fillLabels: Record<string, string> = {
        'none': 'whiteboard.styles.fill.none',
        'semi': 'whiteboard.styles.fill.semi',
        'solid': 'whiteboard.styles.fill.solid',
        'pattern': 'whiteboard.styles.fill.pattern',
    }
    const dashLabels: Record<string, string> = {
        'draw': 'whiteboard.styles.dash.draw',
        'solid': 'whiteboard.styles.dash.solid',
        'dashed': 'whiteboard.styles.dash.dashed',
        'dotted': 'whiteboard.styles.dash.dotted',
    }
    const sizeLabels: Record<string, string> = {
        's': 'whiteboard.styles.size.s',
        'm': 'whiteboard.styles.size.m',
        'l': 'whiteboard.styles.size.l',
        'xl': 'whiteboard.styles.size.xl',
    }
    const fontLabels: Record<string, string> = {
        'draw': 'whiteboard.styles.font.draw',
        'sans': 'whiteboard.styles.font.sans',
        'serif': 'whiteboard.styles.font.serif',
        'mono': 'whiteboard.styles.font.mono',
    }
    const textAlignLabels: Record<string, string> = {
        'start': 'whiteboard.styles.textAlign.start',
        'middle': 'whiteboard.styles.textAlign.middle',
        'end': 'whiteboard.styles.textAlign.end',
    }
    const horizontalAlignLabels: Record<string, string> = {
        'start': 'whiteboard.styles.horizontalAlign.start',
        'middle': 'whiteboard.styles.horizontalAlign.middle',
        'end': 'whiteboard.styles.horizontalAlign.end',
    }
    const verticalAlignLabels: Record<string, string> = {
        'start': 'whiteboard.styles.verticalAlign.start',
        'middle': 'whiteboard.styles.verticalAlign.middle',
        'end': 'whiteboard.styles.verticalAlign.end',
    }
    const geoLabels: Record<string, string> = {
        'rectangle': 'whiteboard.styles.geo.rectangle',
        'ellipse': 'whiteboard.styles.geo.ellipse',
        'triangle': 'whiteboard.styles.geo.triangle',
        'diamond': 'whiteboard.styles.geo.diamond',
        'star': 'whiteboard.styles.geo.star',
        'pentagon': 'whiteboard.styles.geo.pentagon',
        'hexagon': 'whiteboard.styles.geo.hexagon',
        'octagon': 'whiteboard.styles.geo.octagon',
        'rhombus': 'whiteboard.styles.geo.rhombus',
        'rhombus-2': 'whiteboard.styles.geo.rhombus2',
        'oval': 'whiteboard.styles.geo.oval',
        'trapezoid': 'whiteboard.styles.geo.trapezoid',
        'arrow-left': 'whiteboard.styles.geo.arrowLeft',
        'arrow-up': 'whiteboard.styles.geo.arrowUp',
        'arrow-down': 'whiteboard.styles.geo.arrowDown',
        'arrow-right': 'whiteboard.styles.geo.arrowRight',
        'cloud': 'whiteboard.styles.geo.cloud',
        'x-box': 'whiteboard.styles.geo.xBox',
        'check-box': 'whiteboard.styles.geo.checkBox',
        'heart': 'whiteboard.styles.geo.heart',
    }
    const arrowKindLabels: Record<string, string> = {
        'arc': 'whiteboard.styles.arrowKind.arc',
        'elbow': 'whiteboard.styles.arrowKind.elbow',
    }
    const arrowheadLabels: Record<string, string> = {
        'none': 'whiteboard.styles.arrowhead.none',
        'arrow': 'whiteboard.styles.arrowhead.arrow',
        'triangle': 'whiteboard.styles.arrowhead.triangle',
        'square': 'whiteboard.styles.arrowhead.square',
        'dot': 'whiteboard.styles.arrowhead.dot',
        'diamond': 'whiteboard.styles.arrowhead.diamond',
        'inverted': 'whiteboard.styles.arrowhead.inverted',
        'bar': 'whiteboard.styles.arrowhead.bar',
    }
    const splineLabels: Record<string, string> = {
        'line': 'whiteboard.styles.spline.line',
        'cubic': 'whiteboard.styles.spline.cubic',
    }
    const getFrameSizeLabel = (key: string, fallback: string) => {
        if (key === 'screen') return t('whiteboard.contextualToolbar.frame.screen')
        if (key === 'mobile') return t('whiteboard.contextualToolbar.frame.mobile')
        return fallback
    }

	const showToolbar = editor.isIn('select.idle')
    const selectedShapes = editor.getSelectedShapes()

	if (!showToolbar || selectedShapes.length === 0) return null
    const isTextRectangleSelection = selectedShapes.every(
        (shape) => shape.type === 'geo' && shape.meta && shape.meta.textRectangle
    )
    const isMediaSelection = selectedShapes.every(
        (shape) => shape.type === 'image' || shape.type === 'video'
    )

    const sharedStyles = editor.getSharedStyles()
    const currentColorValue = sharedStyles.get(DefaultColorStyle)
    const currentColorItem = currentColorValue?.type === 'shared'
        ? COLORS.find(c => c.value === currentColorValue.value)
        : null
    const currentTextLabelColor = isTextRectangleSelection
        ? (() => {
            const first = (selectedShapes[0] as any)?.props?.labelColor
            if (!first) return null
            const allSame = selectedShapes.every(
                (shape) => (shape as any)?.props?.labelColor === first
            )
            return allSame ? first : null
        })()
        : null
    const currentTextColorItem = currentTextLabelColor
        ? COLORS.find(c => c.value === currentTextLabelColor)
        : null

	const getSelectionBounds = () => {
		const fullBounds = editor.getSelectionRotatedScreenBounds()
		if (!fullBounds) return undefined
		return new Box(fullBounds.x, fullBounds.y, fullBounds.width, 0)
	}

    const handleStyleChange = (style: StyleProp<any>, value: any) => {
        editor.setStyleForSelectedShapes(style, value)
        editor.setStyleForNextShapes(style, value)
    }

    const handleTextColorChange = (value: string) => {
        editor.updateShapes(
            selectedShapes.map(s => ({
                id: s.id,
                type: s.type,
                props: { labelColor: value }
            }))
        )
    }

    const handleOpacityChange = (value: number) => {
        editor.updateShapes(selectedShapes.map(s => ({ id: s.id, opacity: value })))
    }

    const handleFrameSizeChange = (width: number, height: number) => {
        const frames = selectedShapes.filter(s => s.type === 'frame')
        if (frames.length === 0) return
        editor.updateShapes(frames.map(s => ({ id: s.id, type: 'frame', props: { w: width, h: height } })))
    }

    const getDownloadUrlForAsset = (asset: any) => asset?.props?.src || ''

    const getDownloadUrlForShape = (shape: any) => {
        if (editor.isShapeOfType(shape, 'file')) {
            const asset = shape.props?.assetId ? editor.getAsset(shape.props.assetId) : null
            return getDownloadUrlForAsset(asset) || shape.props?.src || ''
        }
        if (editor.isShapeOfType(shape, 'image') || editor.isShapeOfType(shape, 'video')) {
            if (!shape.props?.assetId) return ''
            const asset = editor.getAsset(shape.props.assetId)
            return getDownloadUrlForAsset(asset)
        }
        return ''
    }

    const downloadUrls = selectedShapes
        .map((shape) => getDownloadUrlForShape(shape))
        .filter((url): url is string => Boolean(url))

    const handleOpenDownloads = () => {
        if (typeof window === 'undefined') return
        downloadUrls.forEach((url) => {
            const a = document.createElement('a')
            a.href = url
            a.download = 'rasmo-media'
            if (/^(blob:|data:(image|video)\/)/.test(url)) a.click()
        })
    }

	return (
		<TldrawUiContextualToolbar
            getSelectionBounds={getSelectionBounds}
            label={t('whiteboard.contextualToolbar.label')}
            className="custom-context-toolbar"
        >
            <div style={{
                display: 'flex',
                gap: 4,
                padding: 4,
                background: 'var(--color-panel)',
                borderRadius: 'var(--radius-2)',
                boxShadow: 'var(--shadow-2)',
            }}>
            {isTextRectangleSelection && (
                <_Popover.Root>
                    <_Popover.Trigger asChild dir="ltr">
                        <TldrawUiButton
                            type="icon"
                            title={t('whiteboard.contextualToolbar.textColor')}
                        >
                            {currentTextColorItem ? (
                                <div style={{
                                    width: 18,
                                    height: 18,
                                    borderRadius: '50%',
                                    background: currentTextColorItem.color,
                                    border: '1px solid var(--color-text-3)'
                                }} />
                            ) : (
                                <TldrawUiButtonIcon icon="color" />
                            )}
                        </TldrawUiButton>
                    </_Popover.Trigger>
                    <_Popover.Portal container={container}>
                        <_Popover.Content side="top" sideOffset={8} align="center" className="tlui-popover__content">
                            <div style={{
                            display: 'flex',
                            gap: 4,
                            padding: 8,
                            background: 'var(--color-panel)',
                            borderRadius: 'var(--radius-2)',
                            boxShadow: 'var(--shadow-2)',
                            flexWrap: 'wrap',
                            maxWidth: 240,
                            justifyContent: 'center'
                        }}>
                            {COLORS.map(c => (
                                <button
                                    key={c.value}
                                    onClick={() => handleTextColorChange(c.value)}
                                    style={{
                                        width: 24,
                                        height: 24,
                                        borderRadius: '50%',
                                        background: c.color,
                                        border: currentTextLabelColor === c.value ? '2px solid var(--color-text)' : '1px solid var(--color-text-3)',
                                        cursor: 'pointer',
                                        padding: 0
                                    }}
                                    title={getMappedLabel(colorLabels, c.value)}
                                />
                            ))}
                            </div>
                        </_Popover.Content>
                    </_Popover.Portal>
                </_Popover.Root>
            )}
            {!isTextRectangleSelection && (() => {
                    const currentColorValue = sharedStyles.get(DefaultColorStyle)
                    if (currentColorValue === undefined) return null
                    const currentColorItem = currentColorValue?.type === 'shared'
                        ? COLORS.find(c => c.value === currentColorValue.value)
                        : null

                    return (
                        <_Popover.Root>
                            <_Popover.Trigger asChild dir="ltr">
                                <TldrawUiButton
                                    type="icon"
                                    title={t('whiteboard.contextualToolbar.color')}
                                >
                                    {currentColorItem ? (
                                        <div style={{
                                            width: 18,
                                            height: 18,
                                            borderRadius: '50%',
                                            background: currentColorItem.color,
                                            border: '1px solid var(--color-text-3)'
                                        }} />
                                    ) : (
                                        <TldrawUiButtonIcon icon="color" />
                                    )}
                                </TldrawUiButton>
                            </_Popover.Trigger>
                            <_Popover.Portal container={container}>
                                <_Popover.Content side="top" sideOffset={8} align="center" className="tlui-popover__content">
                                    <div style={{
                                    display: 'flex',
                                    gap: 4,
                                    padding: 8,
                                    background: 'var(--color-panel)',
                                    borderRadius: 'var(--radius-2)',
                                    boxShadow: 'var(--shadow-2)',
                                    flexWrap: 'wrap',
                                    maxWidth: 240,
                                    justifyContent: 'center'
                                }}>
                                    {COLORS.map(c => (
                                        <button
                                            key={c.value}
                                            onClick={() => handleStyleChange(DefaultColorStyle, c.value)}
                                            style={{
                                                width: 24,
                                                height: 24,
                                                borderRadius: '50%',
                                                background: c.color,
                                                border: sharedStyles.get(DefaultColorStyle)?.value === c.value ? '2px solid var(--color-text)' : '1px solid var(--color-text-3)',
                                                cursor: 'pointer',
                                                padding: 0
                                            }}
                                            title={getMappedLabel(colorLabels, c.value)}
                                        />
                                    ))}
                                    </div>
                                </_Popover.Content>
                            </_Popover.Portal>
                        </_Popover.Root>
                    )
            })()}

            {!isTextRectangleSelection && (() => {
                    const fill = sharedStyles.get(DefaultFillStyle)
                    if (fill === undefined) return null
                    return (
                        <_Popover.Root>
                            <_Popover.Trigger asChild dir="ltr">
                                <TldrawUiButton type="icon" title={t('whiteboard.contextualToolbar.fill')}>
                                    <TldrawUiButtonIcon icon="fill-solid" />
                                </TldrawUiButton>
                            </_Popover.Trigger>
                            <_Popover.Portal container={container}>
                                <_Popover.Content side="top" sideOffset={8} align="center" className="tlui-popover__content">
                                    <div style={{ display: 'flex', gap: 4, padding: 8, background: 'var(--color-panel)', borderRadius: 'var(--radius-2)', boxShadow: 'var(--shadow-2)' }}>
                                    {FILL_STYLES.map(s => (
                                        <TldrawUiButton
                                            key={s.value}
                                            type="icon"
                                            data-state={fill.value === s.value ? 'selected' : undefined}
                                            onClick={() => handleStyleChange(DefaultFillStyle, s.value)}
                                            title={getMappedLabel(fillLabels, s.value)}
                                        >
                                            <TldrawUiButtonIcon icon={s.icon} />
                                        </TldrawUiButton>
                                    ))}
                                    </div>
                                </_Popover.Content>
                            </_Popover.Portal>
                        </_Popover.Root>
                    )
                })()}

                {!isTextRectangleSelection && (() => {
                    const dash = sharedStyles.get(DefaultDashStyle)
                    if (dash === undefined) return null
                    return (
                        <_Popover.Root>
                            <_Popover.Trigger asChild dir="ltr">
                                <TldrawUiButton type="icon" title={t('whiteboard.contextualToolbar.dash')}>
                                    <TldrawUiButtonIcon icon="dash-dashed" />
                                </TldrawUiButton>
                            </_Popover.Trigger>
                            <_Popover.Portal container={container}>
                                <_Popover.Content side="top" sideOffset={8} align="center" className="tlui-popover__content">
                                    <div style={{ display: 'flex', gap: 4, padding: 8, background: 'var(--color-panel)', borderRadius: 'var(--radius-2)', boxShadow: 'var(--shadow-2)' }}>
                                    {DASH_STYLES.map(s => (
                                        <TldrawUiButton
                                            key={s.value}
                                            type="icon"
                                            data-state={dash.value === s.value ? 'selected' : undefined}
                                            onClick={() => handleStyleChange(DefaultDashStyle, s.value)}
                                            title={getMappedLabel(dashLabels, s.value)}
                                        >
                                            <TldrawUiButtonIcon icon={s.icon} />
                                        </TldrawUiButton>
                                    ))}
                                    </div>
                                </_Popover.Content>
                            </_Popover.Portal>
                        </_Popover.Root>
                    )
                })()}

                {(() => {
                    const size = sharedStyles.get(DefaultSizeStyle)
                    if (size === undefined) return null
                    return (
                        <_Popover.Root>
                            <_Popover.Trigger asChild dir="ltr">
                                <TldrawUiButton type="icon" title={t('whiteboard.contextualToolbar.size')}>
                                    <TldrawUiButtonIcon icon="size-medium" />
                                </TldrawUiButton>
                            </_Popover.Trigger>
                            <_Popover.Portal container={container}>
                                <_Popover.Content side="top" sideOffset={8} align="center" className="tlui-popover__content">
                                    <div style={{ display: 'flex', gap: 4, padding: 8, background: 'var(--color-panel)', borderRadius: 'var(--radius-2)', boxShadow: 'var(--shadow-2)' }}>
                                    {SIZES.map(s => (
                                        <TldrawUiButton
                                            key={s.value}
                                            type="icon"
                                            data-state={size.value === s.value ? 'selected' : undefined}
                                            onClick={() => handleStyleChange(DefaultSizeStyle, s.value)}
                                            title={getMappedLabel(sizeLabels, s.value)}
                                        >
                                            <TldrawUiButtonIcon icon={s.icon} />
                                        </TldrawUiButton>
                                    ))}
                                    </div>
                                </_Popover.Content>
                            </_Popover.Portal>
                        </_Popover.Root>
                    )
                })()}

                {(() => {
                    const textShapes = selectedShapes.filter(s => s.type === 'text')
                    if (textShapes.length === 0) return null

                    const minScaleValue = 25
                    const maxScaleValue = 400
                    const firstScale = textShapes[0]?.props?.scale ?? 1
                    const isMixed = textShapes.some(s => (s as any)?.props?.scale !== firstScale)
                    const sliderValue = Math.min(maxScaleValue, Math.max(minScaleValue, Math.round(firstScale * 100)))
                    const label = isMixed ? t('whiteboard.contextualToolbar.mixed') : t('whiteboard.contextualToolbar.scalePercent', { value: sliderValue })
                    const selectionCenter = editor.getSelectionPageBounds()?.center

                    const handleScaleChange = (value: number) => {
                        const clampedValue = Math.min(maxScaleValue, Math.max(minScaleValue, value))
                        const nextScale = clampedValue / 100
                        editor.run(() => {
                            textShapes.forEach(shape => {
                                const currentScale = (shape as any)?.props?.scale ?? 1
                                const factor = nextScale / currentScale
                                if (!Number.isFinite(factor) || factor === 1) return
                                editor.resizeShape(shape.id, new Vec(factor, factor), {
                                    scaleOrigin: selectionCenter ?? editor.getShapePageBounds(shape.id)?.center,
                                })
                            })
                        })
                    }

                    return (
                        <_Popover.Root>
                            <_Popover.Trigger asChild dir="ltr">
                                <TldrawUiButton type="icon" title={t('whiteboard.contextualToolbar.textScale')}>
                                    <TldrawUiButtonIcon icon="size-medium" />
                                </TldrawUiButton>
                            </_Popover.Trigger>
                            <_Popover.Portal container={container}>
                                <_Popover.Content side="top" sideOffset={8} align="center" className="tlui-popover__content">
                                    <div style={{ display: 'flex', width: 180, padding: 8, background: 'var(--color-panel)', borderRadius: 'var(--radius-2)', boxShadow: 'var(--shadow-2)' }}>
                                        <TldrawUiSlider
                                            title={t('whiteboard.contextualToolbar.textScale')}
                                            label={label}
                                            min={minScaleValue}
                                            steps={maxScaleValue}
                                            value={sliderValue}
                                            onValueChange={handleScaleChange}
                                            onHistoryMark={(id) => editor.markHistoryStoppingPoint(id)}
                                            ariaValueModifier={1}
                                        />
                                    </div>
                                </_Popover.Content>
                            </_Popover.Portal>
                        </_Popover.Root>
                    )
                })()}

                {(() => {
                    const frames = selectedShapes.filter(s => s.type === 'frame')
                    if (frames.length === 0) return null
                    const matchingSize = FRAME_SIZES.find(size =>
                        frames.every(s => s.props?.w === size.w && s.props?.h === size.h)
                    )

                    return (
                        <_Popover.Root>
                            <_Popover.Trigger asChild dir="ltr">
                                <TldrawUiButton type="icon" title={t('whiteboard.contextualToolbar.frameSize')}>
                                    <TldrawUiButtonIcon icon="corners" />
                                </TldrawUiButton>
                            </_Popover.Trigger>
                            <_Popover.Portal container={container}>
                                <_Popover.Content side="top" sideOffset={8} align="center" className="tlui-popover__content">
                                    <div style={{ display: 'flex', gap: 4, padding: 8, background: 'var(--color-panel)', borderRadius: 'var(--radius-2)', boxShadow: 'var(--shadow-2)' }}>
                                        {FRAME_SIZES.map(size => (
                                            <TldrawUiButton
                                                key={size.key}
                                                type="normal"
                                                data-state={matchingSize?.key === size.key ? 'selected' : undefined}
                                                onClick={() => handleFrameSizeChange(size.w, size.h)}
                                                title={t('whiteboard.contextualToolbar.frameSizeValue', { label: getFrameSizeLabel(size.key, size.label), width: size.w, height: size.h })}
                                                style={{ minWidth: 48 }}
                                            >
                                                {getFrameSizeLabel(size.key, size.label)}
                                            </TldrawUiButton>
                                        ))}
                                    </div>
                                </_Popover.Content>
                            </_Popover.Portal>
                        </_Popover.Root>
                    )
                })()}

                {(() => {
                    const font = sharedStyles.get(DefaultFontStyle)
                    if (font === undefined) return null
                    return (
                        <_Popover.Root>
                            <_Popover.Trigger asChild dir="ltr">
                                <TldrawUiButton type="icon" title={t('whiteboard.contextualToolbar.font')}>
                                    <TldrawUiButtonIcon icon="font-sans" />
                                </TldrawUiButton>
                            </_Popover.Trigger>
                            <_Popover.Portal container={container}>
                                <_Popover.Content side="top" sideOffset={8} align="center" className="tlui-popover__content">
                                    <div style={{ display: 'flex', gap: 4, padding: 8, background: 'var(--color-panel)', borderRadius: 'var(--radius-2)', boxShadow: 'var(--shadow-2)' }}>
                                    {FONT_STYLES.map(s => (
                                        <TldrawUiButton
                                            key={s.value}
                                            type="icon"
                                            data-state={font.value === s.value ? 'selected' : undefined}
                                            onClick={() => handleStyleChange(DefaultFontStyle, s.value)}
                                            title={getMappedLabel(fontLabels, s.value)}
                                        >
                                            <TldrawUiButtonIcon icon={s.icon} />
                                        </TldrawUiButton>
                                    ))}
                                    </div>
                                </_Popover.Content>
                            </_Popover.Portal>
                        </_Popover.Root>
                    )
                })()}

                {(() => {
                    const opacity = editor.getSharedOpacity()
                    if (opacity === undefined) return null
                    return (
                        <_Popover.Root>
                            <_Popover.Trigger asChild dir="ltr">
                                <TldrawUiButton type="icon" title={t('whiteboard.contextualToolbar.opacity')}>
                                    <TldrawUiButtonIcon icon="tool-eraser" />
                                </TldrawUiButton>
                            </_Popover.Trigger>
                            <_Popover.Portal container={container}>
                                <_Popover.Content side="top" sideOffset={8} align="center" className="tlui-popover__content">
                                    <div style={{ display: 'flex', gap: 4, padding: 8, background: 'var(--color-panel)', borderRadius: 'var(--radius-2)', boxShadow: 'var(--shadow-2)' }}>
                                    {OPACITIES.map(o => (
                                        <TldrawUiButton
                                            key={o.value}
                                            type="normal"
                                            onClick={() => handleOpacityChange(o.value)}
                                            title={t('whiteboard.contextualToolbar.opacityValue', { value: o.label })}
                                            style={{ minWidth: 40 }}
                                        >
                                            {o.label}
                                        </TldrawUiButton>
                                    ))}
                                    {isMediaSelection && (
                                        <TldrawUiButton
                                            type="normal"
                                            data-state={
                                                opacity.type === 'shared' && opacity.value === 0 ? 'selected' : undefined
                                            }
                                            onClick={() => handleOpacityChange(0)}
                                            title={t('whiteboard.contextualToolbar.hide')}
                                            style={{ minWidth: 40 }}
                                        >
                                            {t('whiteboard.contextualToolbar.hide')}
                                        </TldrawUiButton>
                                    )}
                                    </div>
                                </_Popover.Content>
                            </_Popover.Portal>
                        </_Popover.Root>
                    )
                })()}

                {!isTextRectangleSelection && (() => {
                    const textAlign = sharedStyles.get(DefaultTextAlignStyle)
                    if (textAlign === undefined) return null
                    const currentItem = STYLES.textAlign.find(s => s.value === textAlign.value)
                    return (
                        <_Popover.Root>
                            <_Popover.Trigger asChild dir="ltr">
                                <TldrawUiButton type="icon" title={t('whiteboard.contextualToolbar.textAlign')}>
                                    <TldrawUiButtonIcon icon={currentItem?.icon || 'text-align-left'} />
                                </TldrawUiButton>
                            </_Popover.Trigger>
                            <_Popover.Portal container={container}>
                                <_Popover.Content side="top" sideOffset={8} align="center" className="tlui-popover__content">
                                    <div style={{ display: 'flex', gap: 4, padding: 8, background: 'var(--color-panel)', borderRadius: 'var(--radius-2)', boxShadow: 'var(--shadow-2)' }}>
                                        {STYLES.textAlign.map(s => (
                                            <TldrawUiButton
                                                key={s.value}
                                                type="icon"
                                                data-state={textAlign.value === s.value ? 'selected' : undefined}
                                                onClick={() => handleStyleChange(DefaultTextAlignStyle, s.value)}
                                                title={s.value}
                                            >
                                                <TldrawUiButtonIcon icon={s.icon} />
                                            </TldrawUiButton>
                                        ))}
                                    </div>
                                </_Popover.Content>
                            </_Popover.Portal>
                        </_Popover.Root>
                    )
                })()}

                {(() => {
                    const hAlign = sharedStyles.get(DefaultHorizontalAlignStyle)
                    const vAlign = sharedStyles.get(DefaultVerticalAlignStyle)
                    if (hAlign === undefined) return null

                    const alignItems = isTextRectangleSelection ? STYLES.textAlign : STYLES.horizontalAlign
                    const alignLabels = isTextRectangleSelection ? textAlignLabels : horizontalAlignLabels
                    const currentHItem = alignItems.find(s => s.value === hAlign.value)

                    return (
                         <_Popover.Root>
                            <_Popover.Trigger asChild dir="ltr">
                                <TldrawUiButton type="icon" title={t('whiteboard.contextualToolbar.labelAlign')}>
                                    <TldrawUiButtonIcon icon={currentHItem?.icon || 'horizontal-align-start'} />
                                </TldrawUiButton>
                            </_Popover.Trigger>
                            <_Popover.Portal container={container}>
                                <_Popover.Content side="top" sideOffset={8} align="center" className="tlui-popover__content">
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 8, background: 'var(--color-panel)', borderRadius: 'var(--radius-2)', boxShadow: 'var(--shadow-2)' }}>
                                        <div style={{ display: 'flex', gap: 4 }}>
                                            {alignItems.map(s => (
                                                <TldrawUiButton
                                                    key={s.value}
                                                    type="icon"
                                                    data-state={hAlign.value === s.value ? 'selected' : undefined}
                                                    onClick={() => handleStyleChange(DefaultHorizontalAlignStyle, s.value)}
                                                    title={getMappedLabel(alignLabels, s.value)}
                                                >
                                                    <TldrawUiButtonIcon icon={s.icon} />
                                                </TldrawUiButton>
                                            ))}
                                        </div>
                                        {!isTextRectangleSelection && vAlign !== undefined && (
                                            <div style={{ display: 'flex', gap: 4, borderTop: '1px solid var(--color-text-3)', paddingTop: 8 }}>
                                                 {STYLES.verticalAlign.map(s => (
                                                    <TldrawUiButton
                                                        key={s.value}
                                                        type="icon"
                                                        data-state={vAlign.value === s.value ? 'selected' : undefined}
                                                        onClick={() => handleStyleChange(DefaultVerticalAlignStyle, s.value)}
                                                        title={s.value}
                                                    >
                                                        <TldrawUiButtonIcon icon={s.icon} />
                                                    </TldrawUiButton>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </_Popover.Content>
                            </_Popover.Portal>
                        </_Popover.Root>
                    )
                })()}

                {!isTextRectangleSelection && (() => {
                    const geo = sharedStyles.get(GeoShapeGeoStyle)
                    if (geo === undefined) return null
                     const currentItem = STYLES.geo.find(s => s.value === geo.value)
                    return (
                        <_Popover.Root>
                            <_Popover.Trigger asChild dir="ltr">
                                <TldrawUiButton type="icon" title={t('whiteboard.contextualToolbar.shape')}>
                                    <TldrawUiButtonIcon icon={currentItem?.icon || 'geo-rectangle'} />
                                </TldrawUiButton>
                            </_Popover.Trigger>
                            <_Popover.Portal container={container}>
                                <_Popover.Content side="top" sideOffset={8} align="center" className="tlui-popover__content">
                                    <div style={{ display: 'flex', flexWrap: 'wrap', maxWidth: 160, gap: 4, padding: 8, background: 'var(--color-panel)', borderRadius: 'var(--radius-2)', boxShadow: 'var(--shadow-2)' }}>
                                        {STYLES.geo.map(s => (
                                            <TldrawUiButton
                                                key={s.value}
                                                type="icon"
                                                data-state={geo.value === s.value ? 'selected' : undefined}
                                                onClick={() => handleStyleChange(GeoShapeGeoStyle, s.value)}
                                                title={s.value}
                                            >
                                                <TldrawUiButtonIcon icon={s.icon} />
                                            </TldrawUiButton>
                                        ))}
                                    </div>
                                </_Popover.Content>
                            </_Popover.Portal>
                        </_Popover.Root>
                    )
                })()}

                {(() => {
                     const arrowKind = sharedStyles.get(ArrowShapeKindStyle)
                     const spline = sharedStyles.get(LineShapeSplineStyle)

                     return (
                        <>
                             {arrowKind !== undefined && (
                                <_Popover.Root>
                                    <_Popover.Trigger asChild dir="ltr">
                                        <TldrawUiButton type="icon" title={t('whiteboard.contextualToolbar.arrowKind')}>
                                            <TldrawUiButtonIcon icon={STYLES.arrowKind.find(s => s.value === arrowKind.value)?.icon || 'arrow-elbow'} />
                                        </TldrawUiButton>
                                    </_Popover.Trigger>
                                    <_Popover.Portal container={container}>
                                        <_Popover.Content side="top" sideOffset={8} align="center" className="tlui-popover__content">
                                            <div style={{ display: 'flex', gap: 4, padding: 8, background: 'var(--color-panel)', borderRadius: 'var(--radius-2)', boxShadow: 'var(--shadow-2)' }}>
                                                {STYLES.arrowKind.map(s => (
                                                    <TldrawUiButton
                                                        key={s.value}
                                                        type="icon"
                                                        data-state={arrowKind.value === s.value ? 'selected' : undefined}
                                                        onClick={() => handleStyleChange(ArrowShapeKindStyle, s.value)}
                                                        title={getMappedLabel(arrowKindLabels, s.value)}
                                                    >
                                                        <TldrawUiButtonIcon icon={s.icon} />
                                                    </TldrawUiButton>
                                                ))}
                                            </div>
                                        </_Popover.Content>
                                    </_Popover.Portal>
                                </_Popover.Root>
                             )}

                             {spline !== undefined && (
                                <_Popover.Root>
                                    <_Popover.Trigger asChild dir="ltr">
                                        <TldrawUiButton type="icon" title={t('whiteboard.contextualToolbar.lineType')}>
                                            <TldrawUiButtonIcon icon={STYLES.spline.find(s => s.value === spline.value)?.icon || 'spline-line'} />
                                        </TldrawUiButton>
                                    </_Popover.Trigger>
                                    <_Popover.Portal container={container}>
                                        <_Popover.Content side="top" sideOffset={8} align="center" className="tlui-popover__content">
                                            <div style={{ display: 'flex', gap: 4, padding: 8, background: 'var(--color-panel)', borderRadius: 'var(--radius-2)', boxShadow: 'var(--shadow-2)' }}>
                                                {STYLES.spline.map(s => (
                                                    <TldrawUiButton
                                                        key={s.value}
                                                        type="icon"
                                                        data-state={spline.value === s.value ? 'selected' : undefined}
                                                        onClick={() => handleStyleChange(LineShapeSplineStyle, s.value)}
                                                        title={getMappedLabel(splineLabels, s.value)}
                                                    >
                                                        <TldrawUiButtonIcon icon={s.icon} />
                                                    </TldrawUiButton>
                                                ))}
                                            </div>
                                        </_Popover.Content>
                                    </_Popover.Portal>
                                </_Popover.Root>
                             )}
                        </>
                     )
                })()}

                {(() => {
                    const start = sharedStyles.get(ArrowShapeArrowheadStartStyle)
                    const end = sharedStyles.get(ArrowShapeArrowheadEndStyle)
                    if (start === undefined && end === undefined) return null

                    return (
                        <_Popover.Root>
                            <_Popover.Trigger asChild dir="ltr">
                                <TldrawUiButton type="icon" title={t('whiteboard.contextualToolbar.arrowheads')}>
                                    <TldrawUiButtonIcon icon="arrowhead-arrow" />
                                </TldrawUiButton>
                            </_Popover.Trigger>
                            <_Popover.Portal container={container}>
                                <_Popover.Content side="top" sideOffset={8} align="center" className="tlui-popover__content">
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 8, background: 'var(--color-panel)', borderRadius: 'var(--radius-2)', boxShadow: 'var(--shadow-2)' }}>
                                        {start !== undefined && (
                                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', maxWidth: 200 }}>
                                                <div style={{ width: '100%', fontSize: 12, color: 'var(--color-text-3)' }}>{t('whiteboard.contextualToolbar.start')}</div>
                                                {STYLES.arrowheadStart.map(s => (
                                                    <TldrawUiButton
                                                        key={s.value}
                                                        type="icon"
                                                        data-state={start.value === s.value ? 'selected' : undefined}
                                                        onClick={() => handleStyleChange(ArrowShapeArrowheadStartStyle, s.value)}
                                                        title={getMappedLabel(arrowheadLabels, s.value)}
                                                    >
                                                        <TldrawUiButtonIcon icon={s.icon} />
                                                    </TldrawUiButton>
                                                ))}
                                            </div>
                                        )}
                                        {end !== undefined && (
                                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', maxWidth: 200, borderTop: (start!==undefined) ? '1px solid var(--color-text-3)' : 'none', paddingTop: (start!==undefined) ? 8 : 0 }}>
                                                 <div style={{ width: '100%', fontSize: 12, color: 'var(--color-text-3)' }}>{t('whiteboard.contextualToolbar.end')}</div>
                                                 {STYLES.arrowheadEnd.map(s => (
                                                    <TldrawUiButton
                                                        key={s.value}
                                                        type="icon"
                                                        data-state={end.value === s.value ? 'selected' : undefined}
                                                        onClick={() => handleStyleChange(ArrowShapeArrowheadEndStyle, s.value)}
                                                        title={getMappedLabel(arrowheadLabels, s.value)}
                                                    >
                                                        <TldrawUiButtonIcon icon={s.icon} />
                                                    </TldrawUiButton>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </_Popover.Content>
                            </_Popover.Portal>
                        </_Popover.Root>
                    )
                })()}

                {downloadUrls.length > 0 && (
                    <TldrawUiButton type="icon" title={t('whiteboard.contextualToolbar.download')} onClick={handleOpenDownloads}>
                        <TldrawUiButtonIcon icon="download" />
                    </TldrawUiButton>
                )}

            </div>
		</TldrawUiContextualToolbar>
	)
})
