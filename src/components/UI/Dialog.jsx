import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Button from './Button';
import './Dialog.css';
import { useAppTranslation } from '../../utils/i18n/app';

/**
 * UI Dialog Component
 * @param {Object} props
 * @param {boolean} props.isOpen - Whether the dialog is open
 * @param {function} props.onClose - Function to close the dialog
 * @param {string} [props.title] - Dialog title
 * @param {React.ReactNode} props.children - Dialog content
 * @param {React.ReactNode} [props.footer] - Custom footer content
 * @param {string} [props.confirmText] - Text for confirm button (if no footer provided)
 * @param {function} [props.onConfirm] - Handler for confirm button
 * @param {string} [props.cancelText='Cancel'] - Text for cancel button
 * @param {boolean} [props.showCloseButton=true] - Whether to show close (X) button in header
 */
const Dialog = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  confirmText,
  onConfirm,
  cancelText = null,
  showCloseButton = true,
  icon,
  confirmVariant = 'danger',
  hideFooter = false,
  maxWidth,
  minWidth,
  className,
}) => {
  const { t } = useAppTranslation()
  const prevOverflow = useRef('')
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      try { prevOverflow.current = document.body.style.overflow || '' } catch {}
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleEscape);
    }

    return () => {
      try { document.body.style.overflow = prevOverflow.current || '' } catch {}
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resolvedCancelText = cancelText != null ? cancelText : t('common.cancel')
  const resolvedConfirmText = confirmText != null ? confirmText : t('common.confirm')
  const overlayClassName = [
    'ui-dialog-overlay',
    className ? `${className}-overlay` : '',
  ].filter(Boolean).join(' ')

  const dialogContent = (
    <div className={overlayClassName} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`ui-dialog${className ? ` ${className}` : ''}`} role="dialog" aria-modal="true" style={{ maxWidth: maxWidth, minWidth: minWidth }}>
        {(title || showCloseButton) && (
          <div className="ui-dialog-header">
            {title && <h2 className="ui-dialog-title">{title}</h2>}
            {showCloseButton && (
              <button className="ui-dialog-close" onClick={onClose} aria-label={t('common.close')}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            )}
          </div>
        )}

        <div className="ui-dialog-content" style={{ textAlign: 'center' }}>
          {icon && (
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
              {icon}
            </div>
          )}
          <div dir="auto" style={{ unicodeBidi: 'plaintext' }}>
            {children}
          </div>
        </div>

        {(footer || onConfirm || onClose) && !hideFooter && (
          <div className="ui-dialog-footer">
            {footer ? (
              footer
            ) : (
              <>
                <Button variant="outline" onClick={onClose}>
                  {resolvedCancelText}
                </Button>
                {onConfirm && (
                  <Button variant={confirmVariant} onClick={onConfirm}>
                    {resolvedConfirmText}
                  </Button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(dialogContent, document.body);
};

export default Dialog;
