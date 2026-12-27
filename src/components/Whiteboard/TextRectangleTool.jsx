import { maybeSnapToGrid, Vec } from '@tldraw/editor'
import { StateNode, createShapeId, toRichText } from 'tldraw'

class TextRectangleTool extends StateNode {
  static id = 'text-rectangle'
  static initial = 'idle'
  static children() {
    return [TextRectangleIdle, TextRectanglePointing]
  }
  shapeType = 'geo'
}

class TextRectangleIdle extends StateNode {
  static id = 'idle'

  onPointerDown(info) {
    this.parent.transition('pointing', info)
  }

  onEnter() {
    this.editor.setCursor({ type: 'cross', rotation: 0 })
  }

  onCancel() {
    this.editor.setCurrentTool('select')
  }
}

class TextRectanglePointing extends StateNode {
  static id = 'pointing'

  onPointerUp() {
    this.complete()
  }

  onPointerMove(info) {
    if (this.editor.inputs.isDragging) {
      const { originPagePoint } = this.editor.inputs
      const id = createShapeId()
      const creatingMarkId = this.editor.markHistoryStoppingPoint(`creating_text_rectangle:${id}`)
      const gridSize = this.editor.getDocumentSettings().gridSize
      const newPoint = maybeSnapToGrid(originPagePoint, this.editor)
      this.editor
        .createShapes([
          {
            id,
            type: 'geo',
            x: newPoint.x,
            y: newPoint.y,
            meta: { textRectangle: true },
            props: {
              w: gridSize * 1,
              h: gridSize * 3,
              geo: 'rectangle',
              align: 'middle',
              verticalAlign: 'start',
              scale: this.editor.user.getIsDynamicResizeMode() ? 1 / this.editor.getZoomLevel() : 1,
              richText: toRichText(''),
            },
          },
        ])
        .select(id)

      const shape = this.editor.getShape(id)
      if (!shape) {
        this.cancel()
        return
      }

      this.editor.setCurrentTool('select.resizing', {
        ...info,
        target: 'selection',
        handle: 'bottom_right',
        isCreating: true,
        creatingMarkId,
        creationCursorOffset: { x: 1, y: 1 },
        onInteractionEnd: () => {
          this.editor.selectNone()
          this.editor.setCurrentTool('text-rectangle')
        },
      })
    }
  }

  onCancel() {
    this.cancel()
  }

  onComplete() {
    this.complete()
  }

  onInterrupt() {
    this.cancel()
  }

  complete() {
    const { originPagePoint } = this.editor.inputs
    const id = createShapeId()
    this.editor.markHistoryStoppingPoint(`creating_text_rectangle:${id}`)
    const scale = this.editor.user.getIsDynamicResizeMode() ? 1 / this.editor.getZoomLevel() : 1
    const gridSize = this.editor.getDocumentSettings().gridSize
    this.editor.createShapes([
      {
        id,
        type: 'geo',
        x: originPagePoint.x,
        y: originPagePoint.y,
        meta: { textRectangle: true },
        props: {
          geo: 'rectangle',
          scale,
          w: gridSize * 1,
          h: gridSize * 3,
          align: 'middle',
          verticalAlign: 'start',
          richText: toRichText(''),
        },
      },
    ])

    const shape = this.editor.getShape(id)
    if (!shape) {
      this.cancel()
      return
    }

    const { w, h } = shape.props
    const delta = new Vec(w / 2, h / 2).mul(scale)
    const parentTransform = this.editor.getShapeParentTransform(shape)
    if (parentTransform) delta.rot(-parentTransform.rotation())
    const newPoint = maybeSnapToGrid(new Vec(shape.x - delta.x, shape.y - delta.y), this.editor)
    this.editor.updateShape({
      id: shape.id,
      type: 'geo',
      x: newPoint.x,
      y: newPoint.y,
      props: {
        geo: 'rectangle',
        w: w * scale,
        h: h * scale,
      },
    })
    this.editor.setEditingShape(id)
    this.editor.emit('select-all-text', { shapeId: id })
    this.editor.selectNone()

    if (this.editor.getInstanceState().isToolLocked) {
      this.parent.transition('idle')
    } else {
      this.editor.setCurrentTool('select', {})
    }
  }

  cancel() {
    this.parent.transition('idle')
  }
}

export { TextRectangleTool }
