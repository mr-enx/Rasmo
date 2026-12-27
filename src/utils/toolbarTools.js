export const HIDDEN_TOOLBAR_TOOLS_KEY = 'editorHiddenToolbarTools'
export const HIDDEN_TOOLBAR_TOOLS_EVENT = 'rasmo:hidden-toolbar-tools'

export const TOOLBAR_TOOL_IDS = [
  'draw',
  'eraser',
  'note',
  'geo',
  'arrow',
  'text-rectangle',
  'media',
  'frame',
  'laser',
  'sticker',
]

export function getHiddenToolbarTools() {
  try {
    const raw = localStorage.getItem(HIDDEN_TOOLBAR_TOOLS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((id) => TOOLBAR_TOOL_IDS.includes(id))
  } catch {
    return []
  }
}

export function setHiddenToolbarTools(ids) {
  const next = Array.isArray(ids)
    ? ids.filter((id) => TOOLBAR_TOOL_IDS.includes(id))
    : []
  try {
    localStorage.setItem(HIDDEN_TOOLBAR_TOOLS_KEY, JSON.stringify(next))
  } catch {}
  try {
    window.dispatchEvent(new CustomEvent(HIDDEN_TOOLBAR_TOOLS_EVENT, { detail: next }))
  } catch {}
  return next
}

export function isToolbarToolHidden(toolId, hiddenTools = getHiddenToolbarTools()) {
  return hiddenTools.includes(toolId)
}
