import React, { useState, useEffect, useId, useRef } from 'react';
import {
  DefaultColorStyle,
  DefaultSizeStyle,
  GeoShapeGeoStyle,
  useEditor,
  useValue,
} from '@tldraw/editor';
import { Eraser } from 'lucide-react';
import { useAppTranslation } from '../../utils/i18n/app';
// @ts-ignore
import { setStickerEmoji, currentStickerEmoji } from './StickerTool';
import {
  getHiddenToolbarTools,
  HIDDEN_TOOLBAR_TOOLS_EVENT,
  HIDDEN_TOOLBAR_TOOLS_KEY,
} from '../../utils/toolbarTools';
import './ModernToolbar.css';

const EMOJIS = ['❤️', '😂', '👍', '👎', '🎉', '🔥', '👀', '✅', '❌', '⭐'];

const PEN_COLORS = [
  { value: 'black', color: 'var(--rasmo-status-black)' },
  { value: 'red', color: 'var(--rasmo-status-red)' },
  { value: 'blue', color: 'var(--rasmo-status-blue)' },
  { value: 'green', color: 'var(--rasmo-status-emerald)' },
  { value: 'yellow', color: 'var(--rasmo-status-amber)' },
  { value: 'orange', color: 'var(--rasmo-status-orange)' },
] as const;

const PEN_COLOR_CSS: Record<string, string> = {
  black: 'var(--rasmo-status-black)',
  grey: 'var(--rasmo-status-zinc)',
  'light-violet': 'var(--rasmo-status-violet)',
  violet: 'var(--rasmo-status-violet)',
  blue: 'var(--rasmo-status-blue)',
  'light-blue': 'var(--rasmo-status-cyan)',
  yellow: 'var(--rasmo-status-amber)',
  orange: 'var(--rasmo-status-orange)',
  green: 'var(--rasmo-status-emerald)',
  'light-green': 'var(--rasmo-status-lime)',
  red: 'var(--rasmo-status-red)',
  'light-red': 'var(--rasmo-status-rose)',
};

const PEN_SIZES = [
  { value: 's', px: 6 },
  { value: 'm', px: 10 },
  { value: 'l', px: 14 },
  { value: 'xl', px: 18 },
] as const;

const NOTE_COLORS = [
  { value: 'yellow', color: 'var(--rasmo-status-amber)' },
  { value: 'orange', color: 'var(--rasmo-status-orange)' },
  { value: 'light-red', color: 'var(--rasmo-status-rose)' },
  { value: 'light-green', color: 'var(--rasmo-status-lime)' },
  { value: 'light-blue', color: 'var(--rasmo-status-cyan)' },
  { value: 'violet', color: 'var(--rasmo-status-violet)' },
  { value: 'blue', color: 'var(--rasmo-status-blue)' },
  { value: 'black', color: 'var(--rasmo-status-black)' },
] as const;

const colorI18nKey = (value: string) => {
  const map: Record<string, string> = {
    'light-violet': 'lightViolet',
    'light-blue': 'lightBlue',
    'light-green': 'lightGreen',
    'light-red': 'lightRed',
  };
  return `whiteboard.colors.${map[value] || value}`;
};

interface ModernToolbarProps {
  boardId?: string;
  onOpenDrawer?: () => void;
  onOpenAIChat?: () => void;
  onOpenMedia?: () => void;
}

const openMediaPicker = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('rasmo:uploadmedia:open'));
  }
};

const ModernToolbar: React.FC<ModernToolbarProps> = () => {
  const { t } = useAppTranslation();
  const editor = useEditor();
  const [activeTool, setActiveTool] = useState('select');
  const [selectedEmoji, setSelectedEmoji] = useState(currentStickerEmoji);
  const [hiddenTools, setHiddenTools] = useState<string[]>(() => getHiddenToolbarTools());
  const [penColor, setPenColorState] = useState('black');
  const [noteColor, setNoteColorState] = useState('yellow');
  const penColorRef = useRef(penColor);
  const noteColorRef = useRef(noteColor);
  penColorRef.current = penColor;
  noteColorRef.current = noteColor;
  const stickyUid = useId();
  const stickyMaskId = `stickyMaskV3-${stickyUid}`;
  const stickyCurlMaskId = `stickyCurlMaskV3-${stickyUid}`;
  const stickyShadowId = `sticky_shadow-${stickyUid}`;
  const stickyCurlBlurFilterId = `stickyCurlBlurFilter-${stickyUid}`;
  const stickyPaintGradientId = `paint0_linear_${stickyUid}`;

  useEffect(() => {
    if (!editor) return;
    const handleChange = () => {
      setActiveTool(editor.getCurrentToolId());
    };
    editor.on('change', handleChange);
    return () => {
      editor.off('change', handleChange);
    };
  }, [editor]);

  useEffect(() => {
    const sync = () => setHiddenTools(getHiddenToolbarTools());
    const onStorage = (e: StorageEvent) => {
      if (e.key === HIDDEN_TOOLBAR_TOOLS_KEY) sync();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(HIDDEN_TOOLBAR_TOOLS_EVENT, sync as EventListener);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(HIDDEN_TOOLBAR_TOOLS_EVENT, sync as EventListener);
    };
  }, []);

  useEffect(() => {
    if (!editor) return;
    if (hiddenTools.includes(activeTool)) {
      editor.setCurrentTool('select');
      setActiveTool('select');
    }
  }, [editor, hiddenTools, activeTool]);

  // Keep tldraw's shared next-color in sync with the active tool's own color.
  useEffect(() => {
    if (!editor) return;
    if (activeTool === 'draw' || activeTool === 'eraser') {
      editor.setStyleForNextShapes(DefaultColorStyle, penColorRef.current);
    } else if (activeTool === 'note') {
      editor.setStyleForNextShapes(DefaultColorStyle, noteColorRef.current);
    }
  }, [editor, activeTool]);

  const isHidden = (toolId: string) => hiddenTools.includes(toolId);

  const assetUrl = (p: string) => {
    const base =
      (typeof document !== 'undefined' && document.baseURI) ||
      (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) ||
      '/';
    try {
      return new URL(p.replace(/^\//, ''), base).toString();
    } catch {
      return p;
    }
  };

  const setTool = (toolId: string) => {
    if (!editor) return;
    editor.run(() => {
      editor.setCurrentTool(toolId);
      if (toolId === 'draw' || toolId === 'eraser') {
        editor.setStyleForNextShapes(DefaultColorStyle, penColorRef.current);
      } else if (toolId === 'note') {
        editor.setStyleForNextShapes(DefaultColorStyle, noteColorRef.current);
      }
    });
    setActiveTool(toolId);
    editor.focus();
  };

  const setPenColor = (value: string) => {
    if (!editor) return;
    setPenColorState(value);
    penColorRef.current = value;
    editor.run(() => {
      editor.setStyleForNextShapes(DefaultColorStyle, value);
      if (editor.getCurrentToolId() !== 'draw') editor.setCurrentTool('draw');
    });
    setActiveTool('draw');
    editor.focus();
  };

  const setPenSize = (value: (typeof PEN_SIZES)[number]['value']) => {
    if (!editor) return;
    editor.run(() => {
      editor.setStyleForNextShapes(DefaultSizeStyle, value);
      if (editor.getCurrentToolId() !== 'draw') editor.setCurrentTool('draw');
    });
    setActiveTool('draw');
    editor.focus();
  };

  const setNoteColor = (value: string) => {
    if (!editor) return;
    setNoteColorState(value);
    noteColorRef.current = value;
    editor.run(() => {
      editor.setStyleForNextShapes(DefaultColorStyle, value);
      if (editor.getCurrentToolId() !== 'note') editor.setCurrentTool('note');
    });
    setActiveTool('note');
    editor.focus();
  };

  const penSize = useValue(
    'pen next size',
    () => (editor ? editor.getStyleForNextShape(DefaultSizeStyle) : 'm'),
    [editor]
  );
  const penTipColor = PEN_COLOR_CSS[penColor] || 'var(--rasmo-color-text-1)';
  const noteIconColor = PEN_COLOR_CSS[noteColor] || 'var(--rasmo-color-sticky)';

  const setTextRectangleTool = () => {
    if (!editor) return;
    editor.run(() => {
      editor.setStyleForNextShapes(GeoShapeGeoStyle, 'rectangle');
      editor.setCurrentTool('text-rectangle');
    });
    setActiveTool('text-rectangle');
    editor.focus();
  };


  const openMedia = () => {
    openMediaPicker();
  };

  const showDraw = !isHidden('draw');
  const showEraser = !isHidden('eraser');
  const showNote = !isHidden('note');
  const showGeo = !isHidden('geo');
  const showArrow = !isHidden('arrow');
  const showText = !isHidden('text-rectangle');
  const showMedia = !isHidden('media');
  const showFrame = !isHidden('frame');
  const showLaser = !isHidden('laser');
  const showSticker = !isHidden('sticker');
  const showSplit = showGeo || showArrow;
  const showSecondary = showDraw || showEraser || showNote || showSticker;
  const isPenPanel =
    (activeTool === 'draw' && showDraw) || (activeTool === 'eraser' && showEraser);
  const isNotePanel = activeTool === 'note' && showNote;
  const secondaryOpen =
    isPenPanel || isNotePanel || (activeTool === 'sticker' && showSticker);

  return (
    <div className="modern-toolbar-root">
      <div className="modern-toolbar-container">
        {showSecondary && (
        <div className={`mt2-secondary ${secondaryOpen ? 'open' : ''}`}>
          <div className="mt2-secondary-card">
            {activeTool === 'sticker' && showSticker ? (
              <div style={{ display: 'flex', gap: '4px', padding: '0 8px', overflow: 'hidden', alignItems: 'center', height: '100%' }}>
                {EMOJIS.map(emoji => (
                  <button
                    key={emoji}
                    className={`mt2-secondary-btn mt2-emoji-btn ${selectedEmoji === emoji ? 'selected' : ''}`}
                    onClick={() => {
                      setStickerEmoji(emoji);
                      setSelectedEmoji(emoji);
                      setTool('sticker');
                    }}
                    title={emoji}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            ) : isNotePanel ? (
              <div className="mt2-pen-opts">
                <div className="mt2-pen-colors" role="group" aria-label={t('whiteboard.contextualToolbar.color')}>
                  {NOTE_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      className={`mt2-color-swatch ${noteColor === c.value ? 'selected' : ''}`}
                      style={{ background: c.color }}
                      onClick={() => setNoteColor(c.value)}
                      title={t(colorI18nKey(c.value))}
                      aria-label={t(colorI18nKey(c.value))}
                    />
                  ))}
                </div>
              </div>
            ) : isPenPanel ? (
              <div className="mt2-pen-opts">
                {showEraser && (
                  <>
                    <button
                      type="button"
                      className={`mt2-secondary-btn mt2-eraser-btn ${activeTool === 'eraser' ? 'active' : ''}`}
                      onClick={() => setTool('eraser')}
                      title={t('whiteboard.toolbar.eraser')}
                    >
                      <Eraser size={18} strokeWidth={2} aria-hidden />
                    </button>
                    <div className="mt2-pen-divider" aria-hidden />
                  </>
                )}

                <div className="mt2-pen-colors" role="group" aria-label={t('whiteboard.contextualToolbar.color')}>
                  {PEN_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      className={`mt2-color-swatch ${penColor === c.value ? 'selected' : ''}`}
                      style={{ background: c.color }}
                      onClick={() => setPenColor(c.value)}
                      title={t(colorI18nKey(c.value))}
                      aria-label={t(colorI18nKey(c.value))}
                    />
                  ))}
                </div>

                <div className="mt2-pen-divider" aria-hidden />

                <div className="mt2-pen-sizes" role="group" aria-label={t('whiteboard.contextualToolbar.size')}>
                  {PEN_SIZES.map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      className={`mt2-size-dot ${penSize === s.value ? 'selected' : ''}`}
                      onClick={() => setPenSize(s.value)}
                      title={t(`whiteboard.styles.size.${s.value}`)}
                      aria-label={t(`whiteboard.styles.size.${s.value}`)}
                    >
                      <span style={{ width: s.px, height: s.px }} />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
        )}

        <div className="mt2-main" data-testid="custom-toolbar">
          <div className="mt2-left">
            <button
              onClick={() => setTool('select')}
              className={`mt2-left-btn top ${activeTool === 'select' ? 'active' : ''}`}
              title={t('whiteboard.toolbar.select')}
            >
              <img alt={t('whiteboard.toolbar.select')} src={activeTool === 'select' ? assetUrl("images/notes-icons/select-1.svg") : assetUrl("images/notes-icons/select.svg")} draggable={false} />
            </button>
            <button
              onClick={() => setTool('hand')}
              className={`mt2-left-btn bottom ${activeTool === 'hand' ? 'active' : ''}`}
              title={t('whiteboard.toolbar.hand')}
            >
              <img alt={t('whiteboard.toolbar.hand')} src={activeTool === 'hand' ? assetUrl("images/notes-icons/grab-1.svg") : assetUrl("images/notes-icons/grab.svg")} draggable={false} />
            </button>
          </div>

          <div className="mt2-center" style={{ position: 'relative' }}>
            {showDraw && (
            <button
              onClick={() => setTool('draw')}
              className={`mt2-big ${activeTool === 'draw' ? 'active' : ''}`}
              title={t('whiteboard.toolbar.draw')}
            >
              <div className="mt2-big-icon">
                <svg className="mt2-pen" width="210" height="360" viewBox="0 -10 64 96" fill="none">
                  <g filter="url(#filter0_i_5757_63551)">
                    <path d="M28.8964 23.3333C27.5809 23.3333 26.4291 24.2161 26.0872 25.4863L16.892 58.2656C16.3002 60.3755 16 62.5565 16 64.7478L16 92H48V64.7591C48 62.5605 47.6979 60.3723 47.1021 58.2559L37.8893 25.5281C37.5623 24.2373 36.4008 23.3333 35.0692 23.3333H28.8964Z" fill="var(--rasmo-status-white)"></path>
                    <path d="M28.8964 23.3333C27.5809 23.3333 26.4291 24.2161 26.0872 25.4863L16.892 58.2656C16.3002 60.3755 16 62.5565 16 64.7478L16 92H48V64.7591C48 62.5605 47.6979 60.3723 47.1021 58.2559L37.8893 25.5281C37.5623 24.2373 36.4008 23.3333 35.0692 23.3333H28.8964Z" fill="url(#paint0_linear_5757_63551)"></path>
                  </g>
                  <g opacity="0.36" filter="url(#filter1_f_5757_63551)">
                    <rect x="28" y="24" width="8" height="68" fill="var(--rasmo-color-text-1)"></rect>
                  </g>
                  <path d="M28.8964 23.3333C27.5809 23.3333 26.4291 24.2161 26.0872 25.4863L16.892 58.2656C16.3002 60.3755 16 62.5565 16 64.7478L16 92H48V64.7591C48 62.5605 47.6979 60.3723 47.1021 58.2559L37.8893 25.5281C37.5623 24.2373 36.4008 23.3333 35.0692 23.3333H28.8964Z" fill="var(--rasmo-status-white)" fillOpacity="0.3"></path>
                  <path d="M26.3279 25.5539L26.3279 25.5539L26.3286 25.5513C26.6411 24.3902 27.6939 23.5833 28.8964 23.5833H35.0692C36.2863 23.5833 37.3481 24.4096 37.6469 25.5894L37.6468 25.5895L37.6486 25.5958L46.8615 58.3236C47.451 60.418 47.75 62.5834 47.75 64.7591V91.75H16.25L16.25 64.7478C16.25 62.5793 16.547 60.421 17.1327 58.3331L26.3279 25.5539Z" stroke="var(--rasmo-color-text)" strokeOpacity="0.3" strokeWidth="0.5"></path>
                  <path d="M31.0016 12.7457C31.1326 12.3034 31.539 12 32.0003 12V12C32.4616 12 32.868 12.3034 32.9991 12.7457L36.3337 24H27.667L31.0016 12.7457Z" fill={penTipColor}></path>
                  <path d="M32.7594 12.8168L35.9988 23.75H28.0018L31.2413 12.8168C31.3409 12.4806 31.6497 12.25 32.0003 12.25C32.3509 12.25 32.6598 12.4806 32.7594 12.8168Z" stroke="var(--rasmo-color-text)" strokeOpacity="0.3" strokeWidth="0.5"></path>
                </svg>
              </div>
            </button>
            )}

            {showNote && (
            <button
              onClick={() => setTool('note')}
              className={`mt2-big ${activeTool === 'note' ? 'active' : ''}`}
              title={t('whiteboard.toolbar.note')}
            >
              <div className="mt2-big-icon">
                <svg
                  className="mt2-sticky"
                  width="210"
                  height="360"
                  viewBox="-5 -20 120 120"
                  fill="none"
                >
                  <g>
                    <path
                      d="M0.459717 0.680176L104.46 0.680243V104.68H0.459717V2.09514V0.680176Z"
                      fill={noteIconColor}
                      style={{ clipPath: `url(#${stickyMaskId})` }}
                    />
                    <g>
                      <mask
                        id={stickyCurlMaskId}
                        maskUnits="userSpaceOnUse"
                        x="0"
                        y="0"
                        width="84"
                        height="84"
                        style={{ maskType: 'alpha' }}
                      >
                        <path
                          d="M31.9819 3.8766C34.7398 1.38156 38.3262 7.51147e-07 42.0452 2.10768e-06L104 2.47061e-05V104H3.61353e-05L3.37915e-06 39.4677C1.22757e-06 35.2289 1.7934 31.188 4.9367 28.3443L31.9819 3.8766Z"
                          fill="var(--rasmo-status-white)"
                        />
                      </mask>
                      <g mask={`url(#${stickyCurlMaskId})`}>
                        <path
                          d="M104 6.74129e-05L54.8928 48.5492L0 104V0L104 6.74129e-05Z"
                          fill={noteIconColor}
                        />
                        <g filter={`url(#${stickyCurlBlurFilterId})`}>
                          <rect
                            x="-26"
                            y="50.6831"
                            width="96.831"
                            height="16.7797"
                            transform="rotate(-41.9127 -26 50.6831)"
                            fill="var(--rasmo-status-black)"
                            fillOpacity="0.3"
                          />
                        </g>
                        <path
                          fillRule="evenodd"
                          clipRule="evenodd"
                          d="M31.526 4.26953L3.2583 29.8513C10.3683 23.4168 26.3782 24.6229 26.3782 24.6229C26.3782 24.6229 25.0586 10.1224 31.526 4.26953Z"
                          fill={noteIconColor}
                        />
                        <path
                          fillRule="evenodd"
                          clipRule="evenodd"
                          d="M31.5262 4.26953L3.25854 29.8513C10.3686 23.4168 26.3784 24.6229 26.3784 24.6229C26.3784 24.6229 25.0588 10.1224 31.5262 4.26953Z"
                          fill={`url(#${stickyPaintGradientId})`}
                        />
                      </g>
                    </g>
                  </g>
                  <defs>
                    <clipPath id={stickyMaskId}>
                      <path
                        d="M50.9701 6.74129e-05L104.97 0V104H0.970459V46.9909L50.9701 6.74129e-05Z"
                        fill="var(--rasmo-color-red)"
                      />
                      <path
                        d="M32.2236 3.8766C34.9815 1.38156 38.5679 7.51147e-07 42.2869 2.10768e-06L104.242 2.47061e-05V104H0.241735L0.241703 39.4677C0.2417 35.2289 2.0351 31.188 5.1784 28.3443L32.2236 3.8766Z"
                        fill="var(--rasmo-status-blue)"
                      />
                      <rect x="250" y="520" width="1" height="1" />
                    </clipPath>
                    <filter
                      id={stickyShadowId}
                      x="0"
                      y="0"
                      width="200%"
                      height="200%"
                      colorInterpolationFilters="sRGB"
                    >
                      <feFlood floodOpacity="0" result="BackgroundImageFix" />
                      <feColorMatrix
                        in="SourceAlpha"
                        type="matrix"
                        values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
                        result="hardAlpha"
                      />
                      <feOffset />
                      <feGaussianBlur stdDeviation="1.5" />
                      <feColorMatrix
                        type="matrix"
                        values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0"
                      />
                      <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_276_2240" />
                      <feColorMatrix
                        in="SourceAlpha"
                        type="matrix"
                        values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
                        result="hardAlpha"
                      />
                      <feOffset />
                      <feGaussianBlur stdDeviation="4" />
                      <feColorMatrix
                        type="matrix"
                        values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.17 0"
                      />
                      <feBlend mode="normal" in2="effect1_dropShadow_276_2240" result="effect2_dropShadow_276_2240" />
                      <feBlend mode="normal" in="SourceGraphic" in2="effect2_dropShadow_276_2240" result="shape" />
                    </filter>
                    <filter
                      id={stickyCurlBlurFilterId}
                      x="-58"
                      y="-45.9995"
                      width="147.267"
                      height="141.169"
                      filterUnits="userSpaceOnUse"
                      colorInterpolationFilters="sRGB"
                    >
                      <feFlood floodOpacity="0" result="BackgroundImageFix" />
                      <feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
                      <feGaussianBlur stdDeviation="16" result="effect1_foregroundBlur_221_5067" />
                    </filter>
                    <linearGradient
                      id={stickyPaintGradientId}
                      x1="18.1477"
                      y1="15.5989"
                      x2="25.7005"
                      y2="25.3824"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop stopColor="var(--rasmo-status-white)" stopOpacity="0.5" />
                      <stop offset="0.319642" stopColor="var(--rasmo-status-white)" stopOpacity="0.2" />
                      <stop offset="1" stopColor="var(--rasmo-status-white)" stopOpacity="0.2" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </button>
            )}

            {showSplit && (
            <div className={`mt2-split ${(activeTool === 'geo' || activeTool === 'arrow') ? 'active' : ''}`}>
              {showGeo && (
              <button
                className={`mt2-split-half ${activeTool === 'geo' ? 'active-half' : ''}`}
                onClick={() => setTool('geo')}
                title={t('whiteboard.toolbar.rectangle')}
              >
                <img
                  className="mt2-split-icon"
                  alt={t('whiteboard.toolbar.rectangle')}
                  src={activeTool === 'geo' ? assetUrl("images/notes-icons/square-2.svg") : assetUrl("images/notes-icons/square.svg")}
                  draggable={false}
                />
              </button>
              )}
              {showArrow && (
              <button
                className={`mt2-split-half ${activeTool === 'arrow' ? 'active-half' : ''}`}
                onClick={() => setTool('arrow')}
                title={t('whiteboard.toolbar.arrow')}
              >
                <img
                  className="mt2-split-icon"
                  alt={t('whiteboard.toolbar.arrow')}
                  src={activeTool === 'arrow' ? assetUrl("images/notes-icons/Arrow-1.svg") : assetUrl("images/notes-icons/Arrow.svg")}
                  draggable={false}
                />
              </button>
              )}
            </div>
            )}

            {(showText || showMedia || showFrame || showLaser || showSticker) && (
              <div className="mt2-divider" />
            )}

            {showText && (
            <button
              className={`mt2-small ${activeTool === 'text-rectangle' ? 'active' : ''}`}
              onClick={setTextRectangleTool}
              title={t('whiteboard.toolbar.textRectangle')}
            >
              <img alt={t('whiteboard.toolbar.textRectangle')} src={activeTool === 'text-rectangle' ? assetUrl("images/notes-icons/Text-1.svg") : assetUrl("images/notes-icons/Text.svg")} draggable={false} />
            </button>
            )}

            {showMedia && (
            <button
              className="mt2-small"
              onClick={openMedia}
              title={t('whiteboard.toolbar.media')}
              onMouseEnter={(e) => {
                const img = e.currentTarget.querySelector('img')
                if (img) img.src = assetUrl('images/notes-icons/square-3.svg')
              }}
              onMouseLeave={(e) => {
                const img = e.currentTarget.querySelector('img')
                if (img) img.src = assetUrl('images/notes-icons/square-1.svg')
              }}
            >
              <img
                alt={t('whiteboard.toolbar.media')}
                src={assetUrl('images/notes-icons/square-1.svg')}
                draggable={false}
              />
            </button>
            )}

            {showFrame && (
            <button
              className={`mt2-small ${activeTool === 'frame' ? 'active' : ''}`}
              onClick={() => setTool('frame')}
              title={t('whiteboard.toolbar.frame')}
            >
              <img alt={t('whiteboard.toolbar.frame')} src={activeTool === 'frame' ? assetUrl("images/notes-icons/Frame-1.svg") : assetUrl("images/notes-icons/Frame.svg")} draggable={false} />
            </button>
            )}

            {showLaser && (
            <button
              className={`mt2-small ${activeTool === 'laser' ? 'active' : ''}`}
              onClick={() => setTool('laser')}
              title={t('whiteboard.toolbar.laser')}
            >
              <img alt={t('whiteboard.toolbar.laser')} src={activeTool === 'laser' ? assetUrl("images/notes-icons/Leaser-1.svg") : assetUrl("images/notes-icons/Leaser.svg")} draggable={false} />
            </button>
            )}

            {showSticker && (
            <button
              className={`mt2-small ${activeTool === 'sticker' ? 'active' : ''}`}
              onClick={() => setTool('sticker')}
              title={t('whiteboard.toolbar.sticker')}
            >
              <span className="mt2-emoji" aria-label={t('whiteboard.toolbar.sticker')}>❤️</span>
            </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModernToolbar;
