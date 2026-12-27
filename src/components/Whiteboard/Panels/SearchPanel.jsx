import React, { useEffect, useRef, useState } from 'react'
import { FileText, Search } from 'lucide-react'
import { EASINGS, atom, track, useEditor } from 'tldraw'
import { useAppTranslation } from '../../../utils/i18n/app'
import './SearchPanel.css'

export const showSearch = atom('showSearch', false)

function moveToShape(editor, shape) {
  const bounds = editor.getShapePageBounds(shape.id)
  if (!bounds) return
  editor.setSelectedShapes([shape.id])
  editor.zoomToSelection({
    animation: { duration: 500, easing: EASINGS.easeInOutCubic },
  })
}

function getShapesWithText(editor, text) {
  if (!text || text.length === 0) return []
  const shapes = editor.getCurrentPageShapes()
  const result = []
  shapes.forEach((shape) => {
    const util = editor.getShapeUtil(shape)
    const shapeText = util.getText(shape)
    if (shapeText && shapeText.includes(text)) {
      result.push({ text: shapeText, shape })
    }
  })
  return result.sort((a, b) => a.text.localeCompare(b.text))
}

export default track(function SearchPanel({ embedded = false }) {
  const editor = useEditor()
  const { t } = useAppTranslation()
  const [searchText, setSearchText] = useState('')
  const inputRef = useRef(null)
  const isActive = showSearch.get()

  useEffect(() => {
    if (isActive) {
      setSearchText('')
      inputRef.current?.focus()
    }
  }, [isActive])

  const trimmed = searchText.trim()
  const results = getShapesWithText(editor, trimmed)

  return (
    <div
      className={`rasmo-search-panel${embedded ? ' rasmo-search-panel--embedded' : ''}`}
      onPointerDown={editor.markEventAsHandled}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          showSearch.set(false)
        }
      }}
    >
      <div className="rasmo-search-panel__header">
        <h3 className="rasmo-search-panel__title">{t('whiteboard.search.title')}</h3>
        <p className="rasmo-search-panel__subtitle">{t('whiteboard.search.subtitle')}</p>
      </div>

      <div className="rasmo-search-panel__input-wrap">
        <Search size={16} strokeWidth={2} className="rasmo-search-panel__input-icon" aria-hidden />
        <input
          ref={inputRef}
          className="rasmo-search-panel__input"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder={t('whiteboard.search.placeholder')}
          autoComplete="off"
          spellCheck={false}
        />
      </div>

      {trimmed ? (
        <div className="rasmo-search-panel__meta">
          {t('whiteboard.search.resultCount', { count: results.length })}
        </div>
      ) : null}

      <div className="rasmo-search-panel__results scroll-light">
        {!trimmed ? (
          <p className="rasmo-search-panel__empty">{t('whiteboard.search.hint')}</p>
        ) : results.length === 0 ? (
          <p className="rasmo-search-panel__empty">{t('whiteboard.search.noResults')}</p>
        ) : (
          results.map((result) => (
            <button
              key={result.shape.id}
              type="button"
              className="rasmo-search-panel__result"
              onClick={() => moveToShape(editor, result.shape)}
            >
              <FileText size={14} strokeWidth={2} className="rasmo-search-panel__result-icon" aria-hidden />
              <span className="rasmo-search-panel__result-text">{result.text}</span>
            </button>
          ))
        )}
      </div>
    </div>
  )
})
