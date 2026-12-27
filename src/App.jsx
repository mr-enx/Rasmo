import React, { useEffect, useRef, useState } from 'react'
import { Download, FolderOpen, Plus, Redo2, Undo2, Scan, Pencil } from 'lucide-react'
import { Tldraw, parseTldrawJsonFile, serializeTldrawJson, FrameShapeUtil } from 'tldraw'
import { compressSnapshot, restoreSnapshot, packSnapshotForStorage, unpackSnapshotFromStorage } from './utils/tldraw-persistence'
import { getAssetUrlsByImport } from '@tldraw/assets/imports.vite.js'
import ModernToolbar from './components/Whiteboard/ModernToolbar'
import { ContextualToolbar } from './components/Whiteboard/ContextualToolbar'
import { StickerTool, StickerShapeUtil, StickerBindingUtil } from './components/Whiteboard/StickerTool'
import { TextRectangleTool } from './components/Whiteboard/TextRectangleTool'
import { CustomGrid } from './components/Whiteboard/Grid'
import RightDrawer from './components/Whiteboard/RightDrawer'
import { showSearch } from './components/Whiteboard/Panels/SearchPanel'

const assets = getAssetUrlsByImport()
const tools = [StickerTool, TextRectangleTool]
const shapes = [StickerShapeUtil, FrameShapeUtil.configure({ showColors: true })]
const bindings = [StickerBindingUtil]
const components = {
  Toolbar: ModernToolbar, Grid: CustomGrid, InFrontOfTheCanvas: ContextualToolbar,
  StylePanel: null, MainMenu: null, PageMenu: null, QuickActions: null,
  HelpMenu: null, DebugPanel: null, DebugMenu: null, ActionsMenu: null,
  NavigationPanel: null, ImageToolbar: null, VideoToolbar: null,
}
const prefix = 'rasmo-community:'
const firstBoard = { id: 'first', name: 'بورد من' }

function readBoards() {
  const saved = JSON.parse(localStorage.getItem(prefix + 'boards') || '[]')
  return saved.length ? saved : [firstBoard]
}

export default function App() {
  const [boards, setBoards] = useState(readBoards)
  const [active, setActive] = useState(() => localStorage.getItem(prefix + 'active'))
  const board = boards.find(b => b.id === active) || boards[0]
  const [tab, setTab] = useState('pages')
  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const editor = useRef(null)
  const backup = useRef(null)
  const media = useRef(null)
  const restore = useRef(null)

  function switchBoard(id) {
    if (id === board.id) return
    localStorage.setItem(prefix + 'active', id)
    setReady(false)
    setOpen(false)
    setActive(id)
  }

  function saveList(next) {
    localStorage.setItem(prefix + 'boards', JSON.stringify(next))
    setBoards(next)
  }

  function add(name, snapshot) {
    const next = { id: crypto.randomUUID(), name }
    saveList([...readBoards(), next])
    restore.current = snapshot
    switchBoard(next.id)
  }

  function rename() {
    const name = prompt('نام بورد', board.name)?.trim()
    if (name) saveList(readBoards().map(b => b.id === board.id ? { ...b, name } : b))
  }

  function onMount(instance) {
    editor.current = instance
    if (restore.current) {
      instance.loadSnapshot(restore.current)
      restore.current = null
      instance.clearHistory()
      instance.zoomToFit()
    }
    setReady(true)
  }

  useEffect(() => {
    const pick = () => media.current.click()
    const sync = e => { if (e.key === prefix + 'boards') setBoards(readBoards()) }
    window.addEventListener('rasmo:uploadmedia:open', pick)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('rasmo:uploadmedia:open', pick)
      window.removeEventListener('storage', sync)
    }
  }, [])

  async function download() {
    setBusy(true)
    try {
      const { records } = JSON.parse(await serializeTldrawJson(editor.current))
      const missingMedia = records.some(r => r.typeName === 'asset' &&
        ['video', 'image'].includes(r.type) && !r.props.src?.startsWith('data:'))
      if (missingMedia) throw new Error('Unresolved media')
      const store = Object.fromEntries(records.map(record => [record.id, record]))
      const snapshot = compressSnapshot({ store })
      const json = JSON.stringify({
        header: { boardId: crypto.randomUUID().slice(0, 10), autoBackup: false },
        tldraw: await packSnapshotForStorage(snapshot),
      })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      a.download = board.name + '.rsm'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 30000)
    } catch {
      alert('پشتیبان کامل نشد. بارگذاری تصویرها و ویدیوها را بررسی کنید و دوباره تلاش کنید.')
    } finally { setBusy(false) }
  }

  async function importFile(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      const store = editor.current.store
      let json = await file.text()
      if (/\.rsm$/i.test(file.name)) {
        const data = JSON.parse(json)
        const unpacked = await unpackSnapshotFromStorage(data.tldraw || data)
        const snapshot = restoreSnapshot(unpacked.document || unpacked, store)
        const records = Object.values(snapshot.store)
        if (!records.some(r => r.typeName === 'page')) throw new Error('Empty snapshot')
        if (records.some(r => r.typeName === 'asset' && ['image','video'].includes(r.type)
          && !r.props.src?.startsWith('data:'))) {
          alert('این بورد به فایل‌های رسانه‌ای جداگانه نیاز دارد. پشتیبانی را انتخاب کنید که رسانه‌ها را در خود دارد.')
          return
        }
        json = JSON.stringify({ tldrawFileFormatVersion: 1, schema: snapshot.schema, records })
      }
      const result = parseTldrawJsonFile({ schema: store.schema, json })
      if (!result.ok) throw new Error('Invalid board')
      // Restore into a fresh IndexedDB store so the open board stays intact.
      add(file.name.replace(/\.(rsm|tldr)$/i, '') + ' (بازیابی)', result.value.getStoreSnapshot())
    } catch {
      alert('فایل باز نشد. یک پشتیبان معتبر با پسوند rsm یا tldr انتخاب کنید.')
    } finally { setBusy(false) }
  }

  async function addMedia(e) {
    const files = Array.from(e.target.files)
    e.target.value = ''
    if (!files.length) return
    const ed = editor.current
    await ed.putExternalContent({ type: 'files', files, point: ed.getViewportPageBounds().center })
    ed.focus()
  }

  return <main className="rasmo-app">
    <header className="bar" dir="rtl">
      <img src="/rasmo.png" alt="رسمو" width="36" height="36" />
      <select aria-label="بوردهای من" value={board.id} disabled={!ready || busy} onChange={e => switchBoard(e.target.value)}>
        {boards.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
      </select>
      <button title="تغییر نام" onClick={rename}><Pencil /></button>
      <button title="بورد جدید" disabled={!ready || busy} onClick={() => {
        const name = prompt('نام بورد جدید')?.trim()
        if (name) add(name)
      }}><Plus /><span>بورد جدید</span></button>
      <div className="spacer" />
      <button title="واگرد" onClick={() => editor.current?.undo()}><Undo2 /></button>
      <button title="از نو" onClick={() => editor.current?.redo()}><Redo2 /></button>
      <button title="نمای کامل" onClick={() => editor.current?.zoomToFit()}><Scan /></button>
      <button title="بازیابی در بورد جدید" disabled={!ready || busy} onClick={() => backup.current.click()}><FolderOpen /><span>بازیابی</span></button>
      <button title="دریافت پشتیبان" className="primary" disabled={!ready || busy} onClick={download}><Download /><span>پشتیبان</span></button>
      <input hidden ref={backup} type="file" accept=".rsm,.tldr" onChange={importFile} />
      <input hidden ref={media} type="file" accept="image/*,video/*" multiple onChange={addMedia} />
    </header>
    <section className="canvas">
      <Tldraw key={board.id} persistenceKey={prefix + board.id} onMount={onMount}
        assetUrls={assets} tools={tools} shapeUtils={shapes} bindingUtils={bindings} components={components}>
        <RightDrawer isOpen={open} onOpenChange={setOpen} activeTab={tab}
          onTabChange={next => { setTab(next); showSearch.set(next === 'search') }} />
      </Tldraw>
    </section>
  </main>
}
