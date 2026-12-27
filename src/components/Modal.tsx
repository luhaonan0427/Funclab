import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from './Icons.tsx'

export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} onCancel={close} aria-labelledby="modal-heading"
    onClick={e=>{ if(e.target===ref.current) close() }}>
    <div className="modal-body">
      <div className="between modal-head">
        <h2 id="modal-heading">{title}</h2>
        <button className="icon-btn" aria-label="关闭" onClick={close}><Icon name="close" size={21}/></button>
      </div>
      {children}
    </div>
  </dialog>
}
