import { useState, type ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { SlidersHorizontal, X } from 'lucide-react'

interface MobileControlDrawerProps {
  title?: string
  primaryAction?: ReactNode
  children: ReactNode
}

export function MobileControlDrawer({
  title = '参数与操作',
  primaryAction,
  children,
}: MobileControlDrawerProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <div className="mobile-drawer-bar">
        {primaryAction}
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger asChild>
            <button type="button" className="lab-btn is-primary">
              <SlidersHorizontal className="icon" style={{ width: 16, height: 16 }} />
              {title}
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="drawer-overlay" />
            <Dialog.Content className="drawer-sheet" aria-describedby={undefined}>
              <div className="drawer-handle-row">
                <Dialog.Title className="drawer-title">{title}</Dialog.Title>
                <Dialog.Close asChild>
                  <button type="button" className="icon-btn" aria-label="关闭面板">
                    <X className="icon" />
                  </button>
                </Dialog.Close>
              </div>
              <div className="drawer-body">{children}</div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </>
  )
}
