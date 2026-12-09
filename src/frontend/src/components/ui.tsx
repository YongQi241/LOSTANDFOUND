import * as Dialog from '@radix-ui/react-dialog';
import { AlertCircle, ArrowLeft, ChevronLeft, ChevronRight, LoaderCircle, PackageSearch, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cloneElement, isValidElement, useId, type ReactNode } from 'react';
import { errorMessage } from '../lib/api';
import type { Post } from '../lib/types';
import { postStatus } from '../lib/types';

export function StatePanel({ title, detail, loading, retry, children }: { title: string; detail?: string; loading?: boolean; retry?: () => unknown; children?: ReactNode }) {
  return <div className="state-panel" role={loading ? 'status' : undefined}>
    {loading ? <LoaderCircle className="spin state-icon" aria-hidden="true" /> : <PackageSearch className="state-icon" aria-hidden="true" />}
    <h2>{title}</h2>{detail && <p>{detail}</p>}{retry && <button className="button secondary" onClick={() => void retry()}>Thử lại</button>}{children}
  </div>;
}
export function ErrorNotice({ error }: { error: unknown }) {
  return error ? <div className="notice error" role="alert"><AlertCircle size={20} aria-hidden="true" /><span>{errorMessage(error)}</span></div> : null;
}
export function Notice({ children }: { children: ReactNode }) { return <div className="notice" role="status">{children}</div>; }
export function Field({ label, name, error, hint, children }: { label: string; name: string; error?: string; hint?: string; children: ReactNode }) {
  const control = isValidElement<{ 'aria-describedby'?: string; 'aria-invalid'?: boolean }>(children)
    ? cloneElement(children, { 'aria-describedby': [...new Set([children.props['aria-describedby'], hint ? name + '-hint' : '', error ? name + '-error' : ''].filter(Boolean))].join(' ') || undefined, 'aria-invalid': Boolean(error) || children.props['aria-invalid'] }) : children;
  return <div className={'field' + (error ? ' invalid' : '')}><label htmlFor={name}>{label}</label>{control}
    {hint && <small id={name + '-hint'}>{hint}</small>}{error && <span id={name + '-error'} className="field-error" role="alert">{error}</span>}</div>;
}
export function Submit({ pending, children }: { pending?: boolean; children: ReactNode }) {
  return <button type="submit" className="button primary" disabled={pending}>{pending && <LoaderCircle size={18} className="spin" aria-hidden="true" />}{pending ? 'Đang xử lý…' : children}</button>;
}
export function Modal({ trigger, title, description, children, open, onOpenChange }: { trigger: ReactNode; title: string; description: string; children: ReactNode; open?: boolean; onOpenChange?: (value: boolean) => void }) {
  const id = useId();
  return <Dialog.Root open={open} onOpenChange={onOpenChange}><Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
    <Dialog.Portal><Dialog.Overlay className="dialog-overlay" /><Dialog.Content className="dialog-content" aria-describedby={id}>
      <Dialog.Title>{title}</Dialog.Title><Dialog.Description id={id}>{description}</Dialog.Description>
      <Dialog.Close className="icon-button dialog-close" aria-label="Đóng hộp thoại"><X size={22} /></Dialog.Close>
      {children}
    </Dialog.Content></Dialog.Portal></Dialog.Root>;
}
export function Pagination({ page, hasNext, setPage }: { page: number; hasNext: boolean; setPage: (page: number) => void }) {
  return <nav className="pagination" aria-label="Phân trang"><button className="icon-button" aria-label="Trang trước" disabled={page === 1} onClick={() => setPage(page - 1)}><ChevronLeft /></button>
    <span aria-current="page">Trang {page}</span><button className="icon-button" aria-label="Trang tiếp theo" disabled={!hasNext} onClick={() => setPage(page + 1)}><ChevronRight /></button></nav>;
}
export function BackLink({ to = '/', children = 'Kết quả tìm kiếm' }: { to?: string; children?: ReactNode }) {
  return <Link className="back-link" to={to}><ArrowLeft size={18} aria-hidden="true" />{children}</Link>;
}
export function Badges({ post }: { post: Post }) {
  return <div className="badges"><span className={'badge ' + post.post_type.toLowerCase()}>{post.post_type === 'LOST' ? 'Mất đồ' : 'Nhặt được'}</span>
    {post.status !== 'ACTIVE' && <span className="badge status">{postStatus[post.status]}</span>}</div>;
}
