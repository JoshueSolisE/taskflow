import { useEffect, useId, useRef } from "react";
import type { MouseEvent, ReactNode } from 'react'
import './Modal.css'

type ModalSize = 'small' | 'medium' | 'large'

interface ModalProps {
    isOpen: boolean
    onClose: () => void
    title: string
    children: ReactNode
    size?: ModalSize
    isDismissible?: boolean
}

export default function Modal({
    isOpen,
    onClose,
    title,
    children,
    size = 'medium',
    isDismissible = true,
}: ModalProps) {
    const titleId = useId()
    const dialogRef = useRef<HTMLDivElement>(null)
    const onCloseRef = useRef(onClose)

    useEffect(() => {
        onCloseRef.current = onClose
    }, [onClose])

    useEffect(() => {
        if (!isOpen) return

        const previousActiveElement = document.activeElement as HTMLElement | null
        const previousOverflow = document.body.style.overflow

        document.body.style.overflow = 'hidden'

        const dialog = dialogRef.current
        const focusableSelector = [
            'button:not(:disabled)',
            'a[href]',
            'input:not(:disabled)',
            'select:not(:disabled)',
            'textarea:not(:disabled)',
            '[tabindex]:not([tabindex="-1"])',
        ].join(',')

        const getFocusableElements = () => 
            dialog
                ? Array.from(
                    dialog.querySelectorAll<HTMLElement>(focusableSelector),
                )
                : []
        
        const focusableElements = getFocusableElements()
        ;(focusableElements[0] ?? dialog)?.focus()

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape' && isDismissible) {
                event.preventDefault()
                onCloseRef.current()
                return
            }

            if (event.key !== 'Tab' || !dialog) return

            const elements = getFocusableElements()

            if (elements.length === 0) {
                event.preventDefault()
                dialog.focus()
                return
            }

            const first = elements[0]
            const last = elements[elements.length -1]

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault()
                last.focus()
                return
            } else if (
                !event.shiftKey &&
                document.activeElement === last
            ) {
                event.preventDefault()
                first.focus()
            }
        }

        document.addEventListener('keydown', handleKeyDown)

        return() => {
            document.removeEventListener('keydown', handleKeyDown)
            document.body.style.overflow = previousOverflow
            previousActiveElement?.focus()
        }
    }, [isOpen, isDismissible])

    if (!isOpen) return null

    function handleBackdropMouseDown(
        event: MouseEvent<HTMLDivElement>,
    ) {
        if (
            event.target === event.currentTarget &&
            isDismissible
        ) {
            onClose()
        }
    }

    return (
        <div
            className="modal-backdrop"
            onMouseDown={handleBackdropMouseDown}
        >
            <div
                ref={dialogRef}
                className={`modal-dialog modal-dialog--${size}`}
                role="dialog"
                aria-modal='true'
                aria-labelledby={titleId}
                tabIndex={-1}
            >
                <header className="modal-header">
                    <h2 id={titleId} className="modal-title">
                        {title}
                    </h2>

                    <button
                        type="button"
                        className="modal-close-button"
                        onClick={onClose}
                        disabled={!isDismissible}
                        aria-label="Close dialog"
                    >
                        <span className="modal-close-icon" aria-hidden="true">
                            ×
                        </span>
                    </button>
                </header>

                <div className="modal-body">
                    {children}
                </div>
            </div>
        </div>
    )
}