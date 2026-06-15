import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { MODAL_SIZE_CLASSES } from './constants'

interface ModalProps {
  isOpen: boolean; onClose: () => void; title: string
  size?: 'sm' | 'md' | 'lg' | 'full'
  children: React.ReactNode; footer?: React.ReactNode
}

export default function Modal({ isOpen, onClose, title, size = 'md', children, footer }: ModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={open => { if (!open) onClose() }}>
      <DialogContent className={MODAL_SIZE_CLASSES[size]}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="py-2">{children}</div>
        {footer && <DialogFooter>{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  )
}

interface ConfirmProps {
  isOpen: boolean; onCancel: () => void; onConfirm: () => void
  title: string; description?: string | React.ReactNode
  confirmLabel?: string; variant?: 'default' | 'danger'; isLoading?: boolean
}
export function ConfirmModal({ isOpen, onCancel, onConfirm, title, description, confirmLabel = 'Confirm', variant = 'default', isLoading }: ConfirmProps) {
  return (
    <Modal isOpen={isOpen} onClose={onCancel} title={title} size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onCancel} disabled={isLoading}>Cancel</Button>
          <Button variant={variant === 'danger' ? 'destructive' : 'default'} onClick={onConfirm} disabled={isLoading}>
            {isLoading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            {confirmLabel}
          </Button>
        </>
      }
    >
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
    </Modal>
  )
}
