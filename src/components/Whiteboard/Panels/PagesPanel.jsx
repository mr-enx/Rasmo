import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  PageItemInput,
  PageRecordType,
  TldrawUiButton,
  TldrawUiButtonIcon,
  track,
  useEditor,
  useReadonly,
  useUiEvents,
  useValue,
} from 'tldraw'
import Dialog from '../../UI/Dialog'
import Button from '../../UI/Button'
import { onMovePage } from '@rasmo-tl/ui/components/PageMenu/edit-pages-shared.mjs'
import './PagesPanel.css'
import { useAppTranslation } from '../../../utils/i18n/app'

export default track(function PagesPanel({ ctx, boardIdRef, embedded = false }) {
  const editor = useEditor()
  const { t } = useAppTranslation()
  const trackEvent = useUiEvents()
  const isReadonlyMode = useReadonly()
  const pages = useValue('pages', () => editor.getPages(), [editor])
  const currentPageId = useValue('currentPageId', () => editor.getCurrentPageId(), [editor])
  const maxPageCountReached = useValue(
    'maxPageCountReached',
    () => editor.getPages().length >= editor.options.maxPages,
    [editor]
  )
  const PREVIEW_WIDTH = 190
  const PREVIEW_HEIGHT = 108
  const ITEM_SPACING = 6
  const ITEM_HEIGHT = PREVIEW_HEIGHT + 36 + ITEM_SPACING * 2
  const PREVIEW_TARGET = 300
  const LONG_PRESS_MS = 220
  const rSortableContainer = useRef(null)
  const rLongPressTimer = useRef(null)
  const [editingPageId, setEditingPageId] = useState(null)
  const [pendingDeletePageId, setPendingDeletePageId] = useState(null)
  const [pagePreviews, setPagePreviews] = useState({})
  const currentPageIdRef = useRef(currentPageId)
  const previewWorkerRef = useRef(null)
  const previewQueueRef = useRef([])
  const previewProcessingRef = useRef(false)
  const previewSnapshotRef = useRef(null)
  const previewSnapshotDirtyRef = useRef(true)
  const previewUrlsRef = useRef({})
  const processQueueRef = useRef(null)
  const rMutables = useRef({
    status: 'idle',
    pointing: null,
    startY: 0,
    startIndex: 0,
    dragIndex: 0,
    longPressReady: false,
    pointerId: null,
  })
  const [sortablePositionItems, setSortablePositionItems] = useState(() =>
    Object.fromEntries(pages.map((page, i) => [page.id, { y: i * ITEM_HEIGHT, offsetY: 0 }]))
  )

  useLayoutEffect(() => {
    setSortablePositionItems(
      Object.fromEntries(pages.map((page, i) => [page.id, { y: i * ITEM_HEIGHT, offsetY: 0 }]))
    )
  }, [ITEM_HEIGHT, pages])

  useEffect(() => {
    if (editingPageId && !pages.find((page) => page.id === editingPageId)) {
      setEditingPageId(null)
    }
  }, [editingPageId, pages])

  useEffect(() => {
    if (pendingDeletePageId && !pages.find((page) => page.id === pendingDeletePageId)) {
      setPendingDeletePageId(null)
    }
  }, [pendingDeletePageId, pages])

  useEffect(() => {
    if (editingPageId && editingPageId !== currentPageId) {
      setEditingPageId(null)
    }
  }, [editingPageId, currentPageId])

  useEffect(() => {
    currentPageIdRef.current = currentPageId
  }, [currentPageId])

  useEffect(() => {
    previewWorkerRef.current = new Worker(new URL('../../../workers/thumbnail.worker.js', import.meta.url), { type: 'module' })
    previewWorkerRef.current.onmessage = (e) => {
      const { blob, pageId } = e.data || {}
      previewProcessingRef.current = false
      if (blob && pageId) {
        const url = URL.createObjectURL(blob)
        const prevUrl = previewUrlsRef.current[pageId]
        if (prevUrl) URL.revokeObjectURL(prevUrl)
        previewUrlsRef.current[pageId] = url
        setPagePreviews((prev) => ({ ...prev, [pageId]: url }))
      }
      if (processQueueRef.current) processQueueRef.current()
    }
    return () => {
      previewWorkerRef.current?.terminate()
      Object.values(previewUrlsRef.current).forEach((url) => URL.revokeObjectURL(url))
      previewUrlsRef.current = {}
    }
  }, [])

  useEffect(() => {
    const ids = new Set(pages.map((page) => page.id))
    setPagePreviews((prev) => {
      const next = {}
      for (const [id, url] of Object.entries(prev)) {
        if (ids.has(id)) {
          next[id] = url
        } else {
          if (previewUrlsRef.current[id]) {
            URL.revokeObjectURL(previewUrlsRef.current[id])
            delete previewUrlsRef.current[id]
          }
        }
      }
      return next
    })
  }, [pages])

  const buildSnapshot = () => {
    const records = [...editor.store.allRecords()]
    const store = {}
    for (const record of records) {
      store[record.id] = record
    }
    return { store }
  }

  const processQueue = () => {
    if (previewProcessingRef.current) return
    const queue = previewQueueRef.current
    if (queue.length === 0) return
    const pageId = queue.shift()
    if (!pages.find((p) => p.id === pageId)) {
      if (processQueueRef.current) processQueueRef.current()
      return
    }
    previewProcessingRef.current = true
    const callback = window.requestIdleCallback || ((cb) => setTimeout(cb, 1))
    callback(
      () => {
        if (!previewWorkerRef.current) {
          previewProcessingRef.current = false
          if (processQueueRef.current) processQueueRef.current()
          return
        }
        if (!previewSnapshotRef.current || previewSnapshotDirtyRef.current) {
          previewSnapshotRef.current = buildSnapshot()
          previewSnapshotDirtyRef.current = false
        }
        previewWorkerRef.current.postMessage({
          snapshot: previewSnapshotRef.current,
          targetSize: PREVIEW_TARGET,
          format: 'image/webp',
          pageId,
        })
      },
      { timeout: 2000 }
    )
  }

  processQueueRef.current = processQueue

  const enqueuePreview = (pageId) => {
    if (!pageId) return
    const queue = previewQueueRef.current
    if (!queue.includes(pageId)) queue.push(pageId)
    if (processQueueRef.current) processQueueRef.current()
  }

  useEffect(() => {
    previewSnapshotDirtyRef.current = true
    pages.forEach((page) => enqueuePreview(page.id))
  }, [pages])

  useEffect(() => {
    previewSnapshotDirtyRef.current = true
    enqueuePreview(currentPageId)
  }, [currentPageId])

  useEffect(() => {
    const intervalId = setInterval(() => {
      previewSnapshotDirtyRef.current = true
      enqueuePreview(currentPageId)
    }, 5000)
    return () => clearInterval(intervalId)
  }, [currentPageId])

  const handlePointerDown = (e) => {
    const { clientY, currentTarget } = e
    const { id, index } = currentTarget.dataset || {}
    if (!id || index === undefined) return
    const mut = rMutables.current
    mut.status = 'pointing'
    mut.pointing = { id, index: Number(index) }
    mut.longPressReady = false
    mut.pointerId = e.pointerId ?? null
    if (rLongPressTimer.current) {
      clearTimeout(rLongPressTimer.current)
    }
    rLongPressTimer.current = setTimeout(() => {
      mut.longPressReady = true
    }, LONG_PRESS_MS)
    const current = sortablePositionItems[id]
    const dragY = current?.y ?? 0
    mut.startY = clientY
    mut.startIndex = Math.max(0, Math.min(Math.round(dragY / ITEM_HEIGHT), pages.length - 1))
    mut.dragIndex = mut.startIndex
  }

  const handlePointerMove = (e) => {
    const mut = rMutables.current
    if (mut.status === 'pointing') {
      if (!mut.longPressReady) return
      const offset = e.clientY - mut.startY
      if (Math.abs(offset) > 5) {
        mut.status = 'dragging'
        if (e.currentTarget.setPointerCapture && mut.pointerId != null) {
          try { e.currentTarget.setPointerCapture(mut.pointerId) } catch {}
        }
      }
    }
    if (mut.status === 'dragging') {
      const offsetY = e.clientY - mut.startY
      const current = sortablePositionItems[mut.pointing.id]
      const dragY = (current?.y ?? 0) + offsetY
      const dragIndex = Math.max(0, Math.min(Math.round(dragY / ITEM_HEIGHT), pages.length - 1))
      const next = { ...sortablePositionItems }
      next[mut.pointing.id] = {
        y: current?.y ?? 0,
        offsetY,
      }
      if (dragIndex !== mut.dragIndex) {
        mut.dragIndex = dragIndex
        for (let i = 0; i < pages.length; i++) {
          const item = pages[i]
          if (item.id === mut.pointing.id) continue
          let y = next[item.id]?.y ?? i * ITEM_HEIGHT
          if (dragIndex === mut.startIndex) {
            y = i * ITEM_HEIGHT
          } else if (dragIndex < mut.startIndex) {
            if (dragIndex <= i && i < mut.startIndex) {
              y = (i + 1) * ITEM_HEIGHT
            } else {
              y = i * ITEM_HEIGHT
            }
          } else if (dragIndex > mut.startIndex) {
            if (dragIndex >= i && i > mut.startIndex) {
              y = (i - 1) * ITEM_HEIGHT
            } else {
              y = i * ITEM_HEIGHT
            }
          }
          if (y !== next[item.id]?.y) {
            next[item.id] = { y, offsetY: 0 }
          }
        }
      }
      setSortablePositionItems(next)
    }
  }

  const handlePointerUp = (e) => {
    const mut = rMutables.current
    if (mut.status === 'dragging' && mut.pointing) {
      const { id, index } = mut.pointing
      onMovePage(editor, id, index, mut.dragIndex, trackEvent)
    }
    if (rLongPressTimer.current) {
      clearTimeout(rLongPressTimer.current)
      rLongPressTimer.current = null
    }
    mut.longPressReady = false
    if (e.currentTarget.releasePointerCapture && mut.pointerId != null) {
      try { e.currentTarget.releasePointerCapture(mut.pointerId) } catch {}
    }
    mut.status = 'idle'
    mut.pointerId = null
  }

  const handleKeyDown = (e) => {
    const mut = rMutables.current
    if (e.key === 'Escape') {
      setSortablePositionItems(
        Object.fromEntries(pages.map((page, i) => [page.id, { y: i * ITEM_HEIGHT, offsetY: 0 }]))
      )
      mut.status = 'idle'
    }
  }

  const handleCreatePageClick = () => {
    if (isReadonlyMode) return
    editor.run(() => {
      editor.markHistoryStoppingPoint('creating page')
      const newPageId = PageRecordType.createId()
      editor.createPage({ name: t('whiteboard.pages.newPageInitialName'), id: newPageId })
      editor.setCurrentPage(newPageId)
      setEditingPageId(newPageId)
      editor.timers.requestAnimationFrame(() => {
        const elm = document.querySelector(`[data-pageid="${newPageId}"]`)
        if (elm) {
          elm.querySelector('button')?.focus()
        }
      })
    })
    trackEvent('new-page', { source: 'page-menu' })
  }

  const changePage = (id) => {
    if (editingPageId && editingPageId !== id) {
      setEditingPageId(null)
    }
    editor.setCurrentPage(id)
    trackEvent('change-page', { source: 'page-menu' })
  }

  const pendingDeletePage = pendingDeletePageId
    ? pages.find((page) => page.id === pendingDeletePageId)
    : null

  return (
    <div
      className={embedded ? undefined : 'tlui-navigation-panel'}
      style={embedded ? { position: 'relative', width: '100%', height: '100%' } : { top: 88 }}
    >
      <div className="tlui-page-menu__wrapper rasmo-pages-wrapper" style={embedded ? { width: '100%', height: '100%' } : undefined}>
        <div className="tlui-page-menu__header">
          <div className="tlui-page-menu__header__title">{t('whiteboard.pages.title')}</div>
        </div>
        <div
          data-testid="page-menu.list"
          className="tlui-page-menu__list tlui-menu__group"
          style={{ height: ITEM_HEIGHT * pages.length + 4 }}
          ref={rSortableContainer}
        >
          {pages.map((page, index) => {
            const position = sortablePositionItems[page.id] ?? {
              y: index * ITEM_HEIGHT,
              offsetY: 0,
            }
            const isEditing = editingPageId === page.id
            const previewUrl = pagePreviews[page.id]
            return (
              <div
                key={page.id}
                data-pageid={page.id}
                data-id={page.id}
                data-index={index}
                data-testid="page-menu.item"
                className="tlui-page_menu__item__sortable rasmo-pages-item"
                style={{
                  zIndex: page.id === currentPageId ? 888 : index,
                  transform: `translate(0px, ${position.y + position.offsetY}px)`,
                  height: ITEM_HEIGHT,
                }}
                onPointerDown={!isReadonlyMode ? handlePointerDown : undefined}
                onPointerUp={!isReadonlyMode ? handlePointerUp : undefined}
                onPointerMove={!isReadonlyMode ? handlePointerMove : undefined}
              >
                {!isReadonlyMode && (
                  <TldrawUiButton
                    type="icon"
                    tabIndex={-1}
                    className="tlui-page_menu__item__sortable__handle"
                    onKeyDown={handleKeyDown}
                  >
                    <TldrawUiButtonIcon icon="drag-handle-dots" />
                  </TldrawUiButton>
                )}
                <div
                  className="rasmo-pages-card"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: ITEM_SPACING,
                    padding: `${ITEM_SPACING}px 8px`,
                    width: '100%',
                    boxSizing: 'border-box',
                  }}
                >
                  <div
                    className="rasmo-pages-preview"
                    style={{
                      width: '100%',
                      height: PREVIEW_HEIGHT,
                      maxWidth: PREVIEW_WIDTH,
                    }}
                    onClick={() => {
                      if (page.id === currentPageId) {
                        if (!isReadonlyMode) {
                          setEditingPageId(page.id)
                        }
                        return
                      }
                      changePage(page.id)
                    }}
                  >
                    {!isReadonlyMode && pages.length > 1 && (
                      <TldrawUiButton
                        type="icon"
                        title={t('whiteboard.pages.deleteTitle')}
                        className="rasmo-pages-delete"
                        onPointerDown={(e) => {
                          e.stopPropagation()
                          e.preventDefault()
                        }}
                        onClick={(e) => {
                          e.stopPropagation()
                          e.preventDefault()
                          setPendingDeletePageId(page.id)
                        }}
                      >
                        <img
                          src="/images/Close.svg"
                          alt={t('whiteboard.pages.deleteAlt')}
                          style={{ width: 14, height: 14 }}
                        />
                      </TldrawUiButton>
                    )}
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt=""
                        draggable={false}
                        onDragStart={(e) => e.preventDefault()}
                        style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', pointerEvents: 'none' }}
                      />
                    ) : (
                      <span style={{ fontSize: 10, color: 'var(--tl-color-muted-3)' }}>{t('whiteboard.pages.previewLabel')}</span>
                    )}
                  </div>
                  {isEditing ? (
                    <div className="tlui-page_menu__item__sortable__title" style={{ height: 36 }}>
                      <PageItemInput
                        id={page.id}
                        name={page.name}
                        isCurrentPage={page.id === currentPageId}
                        onComplete={() => setEditingPageId(null)}
                        onCancel={() => setEditingPageId(null)}
                      />
                    </div>
                  ) : (
                    <div
                      className="rasmo-pages-label"
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        if (page.id === currentPageId) {
                          if (!isReadonlyMode) {
                            setEditingPageId(page.id)
                          }
                          return
                        }
                        changePage(page.id)
                      }}
                      onDoubleClick={() => {
                        if (isReadonlyMode) return
                        setEditingPageId(page.id)
                        if (currentPageId !== page.id) {
                          changePage(page.id)
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && page.id === currentPageId) {
                          if (!isReadonlyMode) {
                            setEditingPageId(page.id)
                          }
                          editor.markEventAsHandled(e)
                        }
                      }}
                    >
                      {page.name}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
        {!isReadonlyMode && (
          <div className="rasmo-pages-add">
            <TldrawUiButton
              type="icon"
              title={maxPageCountReached ? t('whiteboard.pages.maxPageCountReached') : t('whiteboard.pages.createNewPage')}
              disabled={maxPageCountReached}
              onClick={handleCreatePageClick}
            >
              <TldrawUiButtonIcon icon="plus" />
            </TldrawUiButton>
          </div>
        )}
      </div>
      <Dialog
        isOpen={!!pendingDeletePageId}
        onClose={() => setPendingDeletePageId(null)}
        title={t('whiteboard.pages.deleteDialogTitle')}
        className="rtl-dialog"
      >
        <div style={{ padding: '16px', textAlign: 'right' }}>
          <p style={{ marginBottom: 16 }}>
            {t('whiteboard.pages.deleteConfirm', { name: pendingDeletePage?.name ? ` «${pendingDeletePage.name}»` : '' })}
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Button variant="outline" onClick={() => setPendingDeletePageId(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!pendingDeletePageId) return
                editor.markHistoryStoppingPoint('deleting page')
                editor.deletePage(pendingDeletePageId)
                trackEvent('delete-page', { source: 'page-menu' })
                setPendingDeletePageId(null)
              }}
            >
              {t('common.delete')}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
})
