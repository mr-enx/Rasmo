import React from 'react'
import {
  BindingUtil,
  Box,
  DefaultToolbar,
  DefaultToolbarContent,
  Rectangle2d,
  ShapeUtil,
  StateNode,
  TldrawUiMenuItem,
  createShapeId,
  invLerp,
  lerp,
  T,
  useIsToolSelected,
  useTools,
} from 'tldraw'
import { getAppTranslation } from '../../utils/i18n/app'

export let currentStickerEmoji = '❤️'
export const setStickerEmoji = (emoji) => { currentStickerEmoji = emoji }

const offsetX = -20
const offsetY = -20
const getStickerLabel = () => {
  try {
    const language = localStorage.getItem('settingsLanguage') || 'en'
    const translations = getAppTranslation(language)
    const enTranslations = getAppTranslation('en')
    return translations['whiteboard.tools.sticker'] || enTranslations['whiteboard.tools.sticker'] || 'Sticker'
  } catch {
    return 'Sticker'
  }
}

class StickerShapeUtil extends ShapeUtil {
  static type = 'sticker'
  static props = {
    emoji: T.string,
  }

  getDefaultProps() {
    return {
      emoji: '❤️',
    }
  }

  canBind() { return true }
  canEdit() { return false }
  canResize() { return false }
  canSnap() { return false }
  hideRotateHandle() { return true }
  isAspectRatioLocked() { return true }

  getGeometry() {
    return new Rectangle2d({ width: 40, height: 40, x: offsetX, y: offsetY, isFilled: true })
  }

  component(shape) {
    return (
      <div style={{ width: '100%', height: '100%', marginLeft: offsetX, marginTop: offsetY, fontSize: '26px', textAlign: 'center' }}>{shape.props.emoji}</div>
    )
  }

  indicator() {
    return <rect width={40} height={40} x={offsetX} y={offsetY} />
  }

  onTranslateStart(shape) {
    const bindings = this.editor.getBindingsFromShape(shape, 'sticker')
    this.editor.deleteBindings(bindings)
  }

  onTranslateEnd(_initial, sticker) {
    const pageAnchor = this.editor.getShapePageTransform(sticker).applyToPoint({ x: 0, y: 0 })
    const target = this.editor.getShapeAtPoint(pageAnchor, {
      hitInside: true,
      filter: (shape) => shape.id !== sticker.id && this.editor.canBindShapes({ fromShape: sticker, toShape: shape, binding: 'sticker' }),
    })
    if (!target) return

    const targetBounds = Box.ZeroFix(this.editor.getShapeGeometry(target).bounds)
    const pointInTargetSpace = this.editor.getPointInShapeSpace(target, pageAnchor)
    const anchor = {
      x: invLerp(targetBounds.minX, targetBounds.maxX, pointInTargetSpace.x),
      y: invLerp(targetBounds.minY, targetBounds.maxY, pointInTargetSpace.y),
    }

    this.editor.createBinding({ type: 'sticker', fromId: sticker.id, toId: target.id, props: { anchor } })
  }
}

class StickerBindingUtil extends BindingUtil {
  static type = 'sticker'

  getDefaultProps() {
    return { anchor: { x: 0, y: 0 } }
  }

  onAfterChangeToShape({ binding, shapeAfter }) {
    const sticker = this.editor.getShape(binding.fromId)
    if (!sticker) return
    const shapeBounds = this.editor.getShapeGeometry(shapeAfter).bounds
    const shapeAnchor = {
      x: lerp(shapeBounds.minX, shapeBounds.maxX, binding.props.anchor.x),
      y: lerp(shapeBounds.minY, shapeBounds.maxY, binding.props.anchor.y),
    }
    const pageAnchor = this.editor.getShapePageTransform(shapeAfter).applyToPoint(shapeAnchor)
    const stickerParentAnchor = this.editor.getShapeParentTransform(sticker).invert().applyToPoint(pageAnchor)
    this.editor.updateShape({ id: sticker.id, type: 'sticker', x: stickerParentAnchor.x, y: stickerParentAnchor.y })
  }

  onBeforeDeleteToShape({ binding }) {
    this.editor.deleteShape(binding.fromId)
  }
}

class StickerTool extends StateNode {
  static id = 'sticker'

  onEnter() {
    this.editor.setCursor({ type: 'cross', rotation: 0 })
  }

  onPointerDown(info) {
    const { currentPagePoint } = this.editor.inputs
    const stickerId = createShapeId()
    this.editor.markHistoryStoppingPoint()
    this.editor.createShape({ id: stickerId, type: 'sticker', x: currentPagePoint.x, y: currentPagePoint.y, props: { emoji: currentStickerEmoji } })
    this.editor.setSelectedShapes([stickerId])
    this.editor.setCurrentTool('select.translating', {
      ...info,
      target: 'shape',
      shape: this.editor.getShape(stickerId),
      isCreating: true,
      onInteractionEnd: 'sticker',
      onCreate: () => { this.editor.setCurrentTool('sticker') },
    })
  }
}

const overrides = {
  tools(editor, schema) {
    schema['sticker'] = { id: 'sticker', label: getStickerLabel(), icon: 'heart-icon', kbd: 'p', onSelect: () => { editor.setCurrentTool('sticker') } }
    return schema
  },
}

const components = {
  Toolbar: (...props) => {
    const sticker = useTools().sticker
    const isStickerSelected = useIsToolSelected(sticker)
    return (
      <DefaultToolbar {...props}>
        <TldrawUiMenuItem {...sticker} isSelected={isStickerSelected} />
        <DefaultToolbarContent />
      </DefaultToolbar>
    )
  },
}

export { StickerTool, StickerShapeUtil, StickerBindingUtil, overrides, components }
