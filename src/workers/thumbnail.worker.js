const getSegmentPoints = (seg) => {
  if (Array.isArray(seg?.points)) return seg.points
  return []
}

// Helper to get absolute position
const getAbsoluteTransform = (shapeId, shapes) => {
  let x = 0
  let y = 0
  let currentId = shapeId
  while (currentId && shapes[currentId]) {
    const shape = shapes[currentId]
    x += shape.x || 0
    y += shape.y || 0
    currentId = shape.parentId
  }
  return { x, y }
}

// Color mapping for tldraw colors
const COLOR_MAP = {
  'black': '#1d1d1d',
  'grey': '#adb5bd',
  'light-violet': '#e7a0ff',
  'violet': '#ae3ec9',
  'blue': '#4dabf7',
  'light-blue': '#74c0fc',
  'yellow': '#ffd43b',
  'orange': '#ffa94d',
  'green': '#51cf66',
  'light-green': '#8ce99a',
  'light-red': '#ff8787',
  'red': '#ff6b6b'
}

const getColor = (colorName) => {
  return COLOR_MAP[colorName] || '#1d1d1d'
}

const IMAGE_PREVIEW_SCALE = 0.08
const imageBitmapCache = new Map()

const decodeLocalFileUrl = (url) => {
  if (!url || typeof url !== 'string') return ''
  if (!url.startsWith('localfile://open?')) return ''
  try {
    const u = new URL(url)
    const path = u.searchParams.get('path') || ''
    return decodeURIComponent(path)
  } catch {
    const match = url.match(/localfile:\/\/open\?path=([^&]+)/)
    return match ? decodeURIComponent(match[1]) : ''
  }
}

const getPathParts = (filePath) => {
  const raw = String(filePath || '')
  const lastSlash = raw.lastIndexOf('/')
  const lastBackslash = raw.lastIndexOf('\\')
  const idx = Math.max(lastSlash, lastBackslash)
  if (idx === -1) return { dir: '', base: raw, sep: '' }
  const sep = raw[idx]
  return { dir: raw.slice(0, idx), base: raw.slice(idx + 1), sep }
}

const buildCachePathFromBase = (dir, base, sep, isVideo) => {
  const safeBase = String(base || '')
  if (!safeBase || !dir) return ''
  const extMatch = safeBase.match(/(\.[^/.]+)$/)
  const ext = extMatch ? extMatch[1] : ''
  const nameOnly = ext ? safeBase.slice(0, -ext.length) : safeBase
  const joiner = sep || (dir.includes('\\') ? '\\' : '/')
  if (isVideo) {
    return `${dir}${joiner}cache${joiner}${nameOnly}__thumb_50.jpg`
  }
  return `${dir}${joiner}cache${joiner}${nameOnly}__50${ext}`
}

const getCacheUrlFromAsset = (asset) => {
  if (!asset) return null
  let filePath = asset.meta?.filePath
  if (!filePath) {
    const src = asset.props?.src
    if (typeof src === 'string' && src.startsWith('localfile://open?')) {
      filePath = decodeLocalFileUrl(src)
    } else if (typeof src === 'string' && src.startsWith('file:///')) {
      filePath = src.replace(/^file:\/\/\//, '')
      if (/^[a-zA-Z]:\//.test(filePath)) {
        filePath = filePath.replace(/\//g, '\\')
      }
    }
  }
  if (!filePath) return null
  const { dir, base, sep } = getPathParts(filePath)
  const cachePath = buildCachePathFromBase(dir, base, sep, asset?.type === 'video')
  if (!cachePath) return null
  return `localfile://open?path=${encodeURIComponent(cachePath)}`
}

const getImageUrlFromAsset = (asset) => {
  if (!asset) return null
  return getCacheUrlFromAsset(asset)
}

const loadImageBitmap = async (url) => {
  if (!url) return null
  if (!String(url).startsWith('localfile://open?') && !String(url).startsWith('file:///')) return null
  if (imageBitmapCache.has(url)) return imageBitmapCache.get(url)
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const blob = await res.blob()
    const bitmap = await createImageBitmap(blob)
    imageBitmapCache.set(url, bitmap)
    return bitmap
  } catch {
    return null
  }
}

const drawLowQualityImage = async (ctx, url, width, height) => {
  const bitmap = await loadImageBitmap(url)
  if (!bitmap) return false
  const targetW = Math.max(1, Math.floor(width * IMAGE_PREVIEW_SCALE))
  const targetH = Math.max(1, Math.floor(height * IMAGE_PREVIEW_SCALE))
  const tempCanvas = new OffscreenCanvas(targetW, targetH)
  const tempCtx = tempCanvas.getContext('2d')
  tempCtx.imageSmoothingEnabled = true
  tempCtx.drawImage(bitmap, 0, 0, targetW, targetH)
  const prevSmoothing = ctx.imageSmoothingEnabled
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(tempCanvas, 0, 0, width, height)
  ctx.imageSmoothingEnabled = prevSmoothing
  return true
}

const extractText = (props) => {
  if (!props) return ''

  // 1. Simple text string
  if (typeof props.text === 'string') return props.text

  // 2. RichText object
  if (props.richText) {
    // If it has a text property directly
    if (typeof props.richText.text === 'string') return props.richText.text

    // If it is TipTap JSON
    if (props.richText.content && Array.isArray(props.richText.content)) {
      try {
        return props.richText.content.map(block => {
          if (block.content && Array.isArray(block.content)) {
            return block.content.map(span => span.text || '').join('')
          }
          return ''
        }).join('\n')
      } catch (e) {
        return ''
      }
    }
  }

  return ''
}

const getWrappedLines = (ctx, text, maxWidth) => {
  if (maxWidth <= 0 || maxWidth === Infinity) return text.split('\n')

  const sections = text.split('\n')
  const lines = []

  for (const section of sections) {
    // Preserve empty lines (Enters)
    if (section.length === 0) {
      lines.push('')
      continue
    }

    const words = section.split(' ')
    // Note: split(' ') on non-empty string with spaces works as expected
    // e.g. "  ".split(' ') -> ['', '', '']

    let currentLine = words[0]

    // Check if the first word itself is too long
    if (ctx.measureText(currentLine).width > maxWidth) {
      // Break the word
      let remaining = currentLine
      while (remaining.length > 0) {
        let fitCount = 0
        // Find how many chars fit
        let estimatedChars = Math.floor(remaining.length * (maxWidth / ctx.measureText(remaining).width))
        if (estimatedChars === 0) estimatedChars = 1

        while (fitCount < remaining.length && ctx.measureText(remaining.substring(0, fitCount + 1)).width <= maxWidth) {
          fitCount++
        }

        if (fitCount === 0) fitCount = 1

        lines.push(remaining.substring(0, fitCount))
        remaining = remaining.substring(fitCount)
      }
      currentLine = '' // Reset current line as we processed the word
    }

    for (let i = 1; i < words.length; i++) {
      const word = words[i]

      // If we just finished a broken word, start fresh
      if (currentLine === '') {
        currentLine = word
        // Check if this new word is too long (same logic as above)
        if (ctx.measureText(currentLine).width > maxWidth) {
             let remaining = currentLine
             while (remaining.length > 0) {
                let fitCount = 0
                while (fitCount < remaining.length && ctx.measureText(remaining.substring(0, fitCount + 1)).width <= maxWidth) {
                  fitCount++
                }
                if (fitCount === 0) fitCount = 1
                lines.push(remaining.substring(0, fitCount))
                remaining = remaining.substring(fitCount)
             }
             currentLine = ''
        }
        continue
      }

      const width = ctx.measureText(currentLine + " " + word).width

      // If adding the word fits
      if (width <= maxWidth) {
        currentLine += " " + word
      } else {
        // Doesn't fit. Push current line.
        lines.push(currentLine)

        // Now check if the new word itself is too long
        if (ctx.measureText(word).width > maxWidth) {
             let remaining = word
             while (remaining.length > 0) {
                let fitCount = 0
                while (fitCount < remaining.length && ctx.measureText(remaining.substring(0, fitCount + 1)).width <= maxWidth) {
                  fitCount++
                }
                if (fitCount === 0) fitCount = 1
                lines.push(remaining.substring(0, fitCount))
                remaining = remaining.substring(fitCount)
             }
             currentLine = ''
        } else {
             currentLine = word
        }
      }
    }
    // Always push the last line of the section if it exists
    if (currentLine !== '' || (words.length === 1 && words[0] === '')) {
       // If words was [''], currentLine is '', but section length check handled empty section.
       // If section was " ", words=['', ''], currentLine=" ". Pushed.
       if (currentLine !== '') lines.push(currentLine)
    }
  }

  return lines
}

const renderText = (ctx, shape) => {
  const text = extractText(shape.props)
  if (!text) return

  const scale = shape.props?.scale || 1
  const size = shape.props?.size || 'm'
  const fontSizeMap = { s: 16, m: 24, l: 32, xl: 48 }
  const baseFontSize = fontSizeMap[size] || 24
  const fontSize = baseFontSize * scale

  const fontMap = {
    draw: 'Segoe UI Emoji, Segoe UI, sans-serif', // Try to match "draw" style width better? Or just use standard sans
    sans: 'sans-serif',
    serif: 'serif',
    mono: 'monospace'
  }
  // Tldraw 'draw' font is wider (Shantell Sans).
  // On Windows, 'Segoe Print' or 'Comic Sans MS' might be closer in width, but 'sans-serif' is safer for readability.
  // Let's stick to sans-serif but maybe assume it's slightly wider for wrapping calculations?
  // Or just use 'sans-serif' as before but with slightly larger size for measurement?
  // Let's keep it simple for now, but maybe Segoe UI is better on Windows.

  let font = fontMap[shape.props?.font] || 'sans-serif'
  if (shape.props?.font === 'draw') {
      font = 'Comic Sans MS, Segoe Print, sans-serif'
  }

  ctx.font = `${fontSize}px ${font}`

  // Color
  let colorKey = shape.props?.color
  if ((shape.type === 'geo' || shape.type === 'note') && shape.props?.labelColor) {
    colorKey = shape.props.labelColor
  }
  ctx.fillStyle = getColor(colorKey)

  // Alignment
  let align = 'middle'
  if (shape.type === 'text') {
    align = shape.props?.textAlign || 'start'
  } else {
    align = shape.props?.align || 'middle'
  }

  const alignMap = {
    start: 'left',
    middle: 'center',
    end: 'right',
    left: 'left',
    center: 'center',
    right: 'right'
  }
  ctx.textAlign = alignMap[align] || 'left'
  ctx.textBaseline = 'top'

  // Wrapping
  let maxWidth = shape.w
  if (shape.type === 'text') {
    if (shape.props?.autoSize) {
       maxWidth = Infinity // No wrapping for autoSize
    } else {
       // For fixed width text, use the shape width (which is scaled by props.scale in bounds calc)
       // But here we need to match the font size scale.
       // If bounds calc didn't scale w, we should use props.w * scale.
       // Let's assume shape.w is correctly scaled in step 2.
       maxWidth = shape.w
    }
  } else {
     maxWidth = Math.max(10, shape.w - 20 * scale) // Padding scaled
  }

  const lines = getWrappedLines(ctx, text, maxWidth)
  const lineHeight = fontSize * 1.3

  let x = 0
  let y = 0

  if (shape.type === 'text') {
    if (align === 'middle') x = shape.w / 2
    else if (align === 'end') x = shape.w
    else x = 0 // start/left
  } else {
    // geo shape
    const textHeight = lines.length * lineHeight
    const vAlign = shape.props?.verticalAlign || 'middle'

    if (vAlign === 'middle') y = (shape.h - textHeight) / 2
    else if (vAlign === 'start') y = 10 * scale
    else if (vAlign === 'end') y = shape.h - textHeight - 10 * scale

    if (align === 'middle') x = shape.w / 2
    else if (align === 'end') x = shape.w - 10 * scale
    else x = 10 * scale // start/left
  }

  lines.forEach((line, i) => {
    ctx.fillText(line, x, y + i * lineHeight)
  })
}

self.onmessage = async (e) => {
  const { snapshot, targetSize = 300, format = 'image/webp', pageId } = e.data

  try {
    // 1. Parse snapshot
    const storeData = snapshot.store || {}
    const records = Object.values(storeData)
    const recordsById = {}
    for (const record of records) {
      recordsById[record.id] = record
    }

    // Filter shapes
    const shapes = {}
    const shapeRecords = []
    const assetsById = {}

    for (const record of records) {
      if (record.typeName === 'shape') {
        shapes[record.id] = record
        shapeRecords.push(record)
      } else if (record.typeName === 'asset') {
        assetsById[record.id] = record
      }
    }

    let filteredShapeRecords = shapeRecords
    if (pageId) {
      const isInPage = (shape) => {
        if (shape.id === pageId) return true
        let currentId = shape.parentId
        while (currentId) {
          if (currentId === pageId) return true
          const parent = recordsById[currentId]
          if (!parent) return false
          currentId = parent.parentId
        }
        return false
      }
      filteredShapeRecords = shapeRecords.filter(isInPage)
    }

    if (filteredShapeRecords.length === 0) {
      const size = Math.max(1, Math.floor(targetSize))
      const canvas = new OffscreenCanvas(size, size)
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, size, size)
      const blob = await canvas.convertToBlob({ type: format, quality: 0.2 })
      self.postMessage({ blob, pageId })
      return
    }

    // 2. Calculate Bounds - محاسبه bounds با در نظر گرفتن نوع شکل
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity

    const absoluteShapes = filteredShapeRecords.map(shape => {
      const { x, y } = getAbsoluteTransform(shape.id, shapes)

      const shapeScale = shape.props?.scale || 1
      let w, h

      // محاسبه ابعاد بر اساس نوع شکل
      if (shape.type === 'note') {
        const NOTE_SIZE = 200
        const growY = shape.props?.growY || 0
        w = NOTE_SIZE
        h = NOTE_SIZE + growY
      } else if (shape.type === 'line' || shape.type === 'arrow') {
        if (shape.props?.handles) {
          const handles = Object.values(shape.props.handles)
          if (handles.length > 0) {
            let minHX = Infinity, maxHX = -Infinity, minHY = Infinity, maxHY = -Infinity
            handles.forEach(h => {
              minHX = Math.min(minHX, h.x)
              maxHX = Math.max(maxHX, h.x)
              minHY = Math.min(minHY, h.y)
              maxHY = Math.max(maxHY, h.y)
            })
            w = maxHX - minHX || 10
            h = maxHY - minHY || 10
          } else {
            w = shape.props?.w || 100
            h = shape.props?.h || 100
          }
        } else {
          w = shape.props?.w || 100
          h = shape.props?.h || 100
        }
      } else if (shape.type === 'draw') {
        if (shape.props?.segments) {
          let minSX = Infinity, maxSX = -Infinity, minSY = Infinity, maxSY = -Infinity
          shape.props.segments.forEach(seg => {
            getSegmentPoints(seg).forEach(p => {
              minSX = Math.min(minSX, p.x)
              maxSX = Math.max(maxSX, p.x)
              minSY = Math.min(minSY, p.y)
              maxSY = Math.max(maxSY, p.y)
            })
          })
          w = (maxSX - minSX) || 10
          h = (maxSY - minSY) || 10
        } else {
          w = shape.props?.w || 100
          h = shape.props?.h || 100
        }
      } else {
        // برای سایر اشکال (geo, text, image, frame) از props استفاده کن
        w = shape.props?.w || 100
        h = shape.props?.h || 100
      }

      // Apply shape scale
      w *= shapeScale
      h *= shapeScale

      return { ...shape, absX: x, absY: y, w, h }
    })

    for (const s of absoluteShapes) {
      minX = Math.min(minX, s.absX)
      minY = Math.min(minY, s.absY)
      maxX = Math.max(maxX, s.absX + s.w)
      maxY = Math.max(maxY, s.absY + s.h)
    }

    if (!isFinite(minX) || !isFinite(minY)) {
      self.postMessage({ error: 'Invalid bounds' })
      return
    }

    const width = Math.max(1, maxX - minX)
    const height = Math.max(1, maxY - minY)
    const padding = 20

    // 3. Setup Canvas
    const scale = Math.min(targetSize / width, targetSize / height)
    const finalW = Math.floor(width * scale) + padding * 2
    const finalH = Math.floor(height * scale) + padding * 2

    const canvas = new OffscreenCanvas(finalW, finalH)
    const ctx = canvas.getContext('2d')

    // Fill background
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, finalW, finalH)

    // Setup transform
    ctx.translate(padding, padding)
    ctx.scale(scale, scale)
    ctx.translate(-minX, -minY)

    // 4. Render Loop
    absoluteShapes.sort((a, b) => (a.index || '').localeCompare(b.index || ''))

    for (const shape of absoluteShapes) {
      try {
        ctx.save()
        ctx.translate(shape.absX, shape.absY)

        if (shape.rotation) {
          ctx.rotate(shape.rotation)
        }

        // Get color and styles
        const color = getColor(shape.props?.color)
        const fill = shape.props?.fill || 'none'
        const size = shape.props?.size || 'm'

        // Line width based on size
        const lineWidths = { s: 2, m: 3.5, l: 5, xl: 10 }
        ctx.lineWidth = (lineWidths[size] || 3.5) / scale
        ctx.strokeStyle = color

        // Render based on type
        switch (shape.type) {
          case 'geo':
          case 'frame':
            ctx.strokeStyle = '#979797ff'
            ctx.fillStyle = '#fdfdfd4f'
            const geoType = shape.props?.geo || 'rectangle'

              ctx.lineWidth = 2 / scale;

    ctx.fillRect(0, 0, shape.w, shape.h)
            // Set fill
            if (fill !== 'none') {
              if (fill === 'solid') {
                ctx.fillStyle = color
              } else if (fill === 'semi') {
                ctx.fillStyle = color + '44'
              } else if (fill === 'pattern') {
                ctx.fillStyle = color + '22'
              }
            }

            ctx.beginPath()
            if (shape.props?.color === 'black') {ctx.fillStyle = '#E8E8E8';}
            if (geoType === 'ellipse') {
              ctx.ellipse(shape.w/2, shape.h/2, shape.w/2, shape.h/2, 0, 0, 2 * Math.PI)
            } else if (geoType === 'triangle') {
              ctx.moveTo(shape.w/2, 0)
              ctx.lineTo(shape.w, shape.h)
              ctx.lineTo(0, shape.h)
              ctx.closePath()
            } else if (geoType === 'diamond') {
              ctx.moveTo(shape.w/2, 0)
              ctx.lineTo(shape.w, shape.h/2)
              ctx.lineTo(shape.w/2, shape.h)
              ctx.lineTo(0, shape.h/2)
              ctx.closePath()
            } else {
              ctx.rect(0, 0, shape.w, shape.h)
            }

            if (fill !== 'none') {
              ctx.fill()
            }
            ctx.stroke()

            renderText(ctx, shape)
            break

          case 'line':
          case 'arrow':
            if (shape.props?.handles) {
              const handles = Object.values(shape.props.handles)
              if (handles.length >= 2) {
                ctx.beginPath()
                ctx.moveTo(handles[0].x, handles[0].y)

                for (let i = 1; i < handles.length; i++) {
                  ctx.lineTo(handles[i].x, handles[i].y)
                }

                ctx.stroke()

                // Draw arrowhead if arrow type
                if (shape.type === 'arrow' && handles.length >= 2) {
                  const last = handles[handles.length - 1]
                  const prev = handles[handles.length - 2]
                  const angle = Math.atan2(last.y - prev.y, last.x - prev.x)
                  const arrowSize = 15 / scale

                  ctx.beginPath()
                  ctx.moveTo(last.x, last.y)
                  ctx.lineTo(
                    last.x - arrowSize * Math.cos(angle - Math.PI / 6),
                    last.y - arrowSize * Math.sin(angle - Math.PI / 6)
                  )
                  ctx.moveTo(last.x, last.y)
                  ctx.lineTo(
                    last.x - arrowSize * Math.cos(angle + Math.PI / 6),
                    last.y - arrowSize * Math.sin(angle + Math.PI / 6)
                  )
                  ctx.stroke()
                }
              }
            }
            break

          case 'draw':
            if (shape.props?.segments && shape.props.segments.length > 0) {
              ctx.beginPath()
              ctx.lineCap = 'round'
              ctx.lineJoin = 'round'

              let isFirstPoint = true
              shape.props.segments.forEach(seg => {
                const points = getSegmentPoints(seg)
                points.forEach((p) => {
                  if (isFirstPoint) {
                    ctx.moveTo(p.x, p.y)
                    isFirstPoint = false
                  } else {
                    ctx.lineTo(p.x, p.y)
                  }
                })
              })

              ctx.stroke()
            }
            break

          case 'note':
            // Shadow
            ctx.fillStyle = 'rgba(255, 0, 0, 0.1)'
            const shadowOffset = 4 * scale
            ctx.fillRect(shadowOffset, shadowOffset, shape.w, shape.h)
            ctx.fillStyle = color

            if (shape.props?.color === 'black') {ctx.fillStyle = '#FCE19C';}
            ctx.fillRect(0, 0, shape.w, shape.h)

            renderText(ctx, shape)
            break

          case 'text':
            renderText(ctx, shape)
            break



          case 'image':
            {
              const asset = shape.props?.assetId ? assetsById[shape.props.assetId] : null
              const url = getImageUrlFromAsset(asset)
              const ok = url ? await drawLowQualityImage(ctx, url, shape.w, shape.h) : false
              if (!ok) {
                ctx.fillStyle = '#f0f0f0'
                ctx.fillRect(0, 0, shape.w, shape.h)
                ctx.strokeStyle = '#cccccc'
                ctx.strokeRect(0, 0, shape.w, shape.h)

                ctx.fillStyle = '#999999'
                ctx.font = `${20 / scale}px sans-serif`
                ctx.textAlign = 'center'
                ctx.textBaseline = 'middle'
                ctx.fillText('🖼️', shape.w / 2, shape.h / 2)
              }
            }
            break

          case 'video':
            {
              const asset = shape.props?.assetId ? assetsById[shape.props.assetId] : null
              const url = getImageUrlFromAsset(asset)
              const ok = url ? await drawLowQualityImage(ctx, url, shape.w, shape.h) : false
              if (!ok) {
                ctx.fillStyle = '#f0f0f0'
                ctx.fillRect(0, 0, shape.w, shape.h)
                ctx.strokeStyle = '#cccccc'
                ctx.strokeRect(0, 0, shape.w, shape.h)

                ctx.fillStyle = '#999999'
                ctx.font = `${20 / scale}px sans-serif`
                ctx.textAlign = 'center'
                ctx.textBaseline = 'middle'
                ctx.fillText('🎥', shape.w / 2, shape.h / 2)
              }
            }
            break

          case 'file':
            ctx.fillStyle = '#f0f0f0'
            ctx.fillRect(0, 0, shape.w, shape.h)
            ctx.strokeStyle = '#cccccc'
            ctx.strokeRect(0, 0, shape.w, shape.h)

            ctx.fillStyle = '#999999'
            ctx.font = `${30 / scale}px sans-serif`
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText('📄', shape.w / 2, shape.h / 2)
            break

        case 'sticker':
            const scaleFactor = 0.5; // ضریب مقیاس را تنظیم کنید. مقدار کوچکتر، مستطیل کوچکتر است.
              if (shape.props?.emoji === '❤️') {ctx.fillStyle = '#ff0000ff';}
              if (shape.props?.emoji === '😂') {ctx.fillStyle = '#f8fc05ff';}
              if (shape.props?.emoji === '👍') {ctx.fillStyle = '#f8fc05ff';}
              if (shape.props?.emoji === '👎') {ctx.fillStyle = '#f8fc05ff';}
              if (shape.props?.emoji === '🎉') {ctx.fillStyle = '#ff6600ff';}
              if (shape.props?.emoji === '🔥') {ctx.fillStyle = '#fcae05ff';}
              if (shape.props?.emoji === '✅') {ctx.fillStyle = '#15ff00ff';}
              if (shape.props?.emoji === '❌') {ctx.fillStyle = '#ff0000ff';}
              if (shape.props?.emoji === '⭐') {ctx.fillStyle = '#f8fc05ff';}
            ctx.fillRect(-20 * scaleFactor, -20 * scaleFactor, shape.w * scaleFactor / 2.53, shape.h * scaleFactor / 2.53);
        break;



          default:
            // Draw bounding box for unknown types
            ctx.strokeStyle = '#cccccc'
            ctx.strokeRect(0, 0, shape.w, shape.h)
            break
        }

        ctx.restore()
      } catch (err) {
        console.error('Error rendering shape:', shape.type, err)
      }
    }

    // 5. Export
    const blob = await canvas.convertToBlob({ type: format, quality: 0.2 })
    self.postMessage({ blob, pageId })

  } catch (err) {
    console.error('Worker error:', err)
    self.postMessage({ error: err.message })
  }
}
