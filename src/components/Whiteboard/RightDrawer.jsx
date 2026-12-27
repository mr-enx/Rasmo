import React, { useMemo } from 'react'
import { LayoutGrid, Search, X, PanelRightOpen } from 'lucide-react'
import Button from '../UI/Button'
import PagesPanel from './Panels/PagesPanel.jsx'
import SearchPanel from './Panels/SearchPanel.jsx'
import { useAppTranslation } from '../../utils/i18n/app'

const VALID_TABS = new Set(['pages', 'search'])

export default function RightDrawer({ ctx, boardIdRef, editorRef, activeTab, onTabChange, isOpen, onOpenChange, onOpenLogin }) {
  const { t } = useAppTranslation()
  const resolvedActiveTab = VALID_TABS.has(activeTab) ? activeTab : 'pages'
  const resolvedIsOpen = typeof isOpen === 'boolean' ? isOpen : false
  const handleTabChange = typeof onTabChange === 'function' ? onTabChange : () => {}
  const handleOpenChange = typeof onOpenChange === 'function' ? onOpenChange : () => {}
  const drawerWidth = 320
  const handleWidth = 60
  const closedOffset = drawerWidth - handleWidth

  const tabs = useMemo(
    () => [
      { id: 'pages', Icon: LayoutGrid, label: t('whiteboard.rightPanel.tabs.pages') },
      { id: 'search', Icon: Search, label: t('whiteboard.rightPanel.tabs.search') },
    ],
    [t]
  )

  const panelContent = () => {
    if (resolvedActiveTab === 'pages') {
      return <PagesPanel ctx={ctx} boardIdRef={boardIdRef} embedded />
    }
    if (resolvedActiveTab === 'search') {
      return <SearchPanel embedded />
    }
    return null
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: 64,
        right: 8,
        bottom: 12,
        width: drawerWidth,
        zIndex: 2500,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        pointerEvents: 'all',
        transform: `translateX(${resolvedIsOpen ? 0 : closedOffset}px)`,
        transition: 'transform 220ms ease',
      }}
    >
      <div
        style={{
          background: 'var(--rasmo-color-surface-2)',
          border: '1px solid var(--rasmo-color-border)',
          borderRadius: 16,
          padding: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        {resolvedIsOpen ? (
          <>
            <div
              style={{
                flex: 1,
                background: 'var(--rasmo-color-surface-2)',
                borderRadius: 999,
                padding: 6,
                display: 'flex',
                gap: 6,
                justifyContent: 'center',
              }}
            >
              {tabs.map((tab) => {
                const isActive = resolvedActiveTab === tab.id
                const TabIcon = tab.Icon
                return (
                  <Button
                    key={tab.id}
                    variant="secondary"
                    onClick={() => handleTabChange(tab.id)}
                    style={{
                      minWidth: 0,
                      padding: 6,
                      borderRadius: 999,
                      background: isActive ? 'var(--rasmo-status-white)' : 'var(--rasmo-color-surface-2)',
                      border: '1px solid var(--rasmo-color-border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--rasmo-color-text-1)',
                    }}
                    title={tab.label}
                  >
                    <TabIcon size={18} strokeWidth={2} aria-hidden />
                  </Button>
                )
              })}
            </div>
            <Button
              variant="secondary"
              onClick={() => handleOpenChange(false)}
              style={{
                minWidth: 0,
                padding: 6,
                borderRadius: 10,
                background: 'var(--rasmo-color-surface)',
                border: '1px solid var(--rasmo-color-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--rasmo-color-text-1)',
              }}
              title={t('whiteboard.rightPanel.toggleClose')}
            >
              <X size={16} strokeWidth={2} aria-hidden />
            </Button>
          </>
        ) : (
          <Button
            variant="secondary"
            onClick={() => handleOpenChange(true)}
            style={{
              width: handleWidth,
              padding: 8,
              borderRadius: 10,
              background: 'var(--rasmo-color-surface)',
              border: '1px solid var(--rasmo-color-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 'auto',
              color: 'var(--rasmo-color-text-1)',
            }}
            title={t('whiteboard.rightPanel.toggleOpen')}
          >
            <PanelRightOpen size={18} strokeWidth={2} aria-hidden />
          </Button>
        )}
      </div>
      {resolvedIsOpen && (
        <div
          style={{
            flex: '1 1 auto',
            minHeight: 0,
            background: 'var(--rasmo-color-surface)',
            border: '1px solid var(--rasmo-color-border)',
            borderRadius: 16,
            padding: 12,
            overflow: resolvedActiveTab === 'search' ? 'hidden' : 'auto',
            display: resolvedActiveTab === 'search' ? 'flex' : 'block',
            flexDirection: resolvedActiveTab === 'search' ? 'column' : undefined,
          }}
        >
          {panelContent()}
        </div>
      )}
    </div>
  )
}
