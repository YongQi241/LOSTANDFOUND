import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ErrorNotice, Field, Modal, Submit } from './ui';

export function ConfirmAction({ label, title, description, action, onSuccess, reasonRequired = false, danger = false }: {
  label: string; title: string; description: string; action: (reason: string) => Promise<unknown>;
  onSuccess: (result: unknown) => void; reasonRequired?: boolean; danger?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const form = useForm<{ reason: string }>({ defaultValues: { reason: '' } });
  const mutation = useMutation({ mutationFn: (reason: string) => action(reason), onSuccess: result => { setOpen(false); form.reset(); onSuccess(result); } });
  return <Modal open={open} onOpenChange={value => { setOpen(value); if (!value) mutation.reset(); }} title={title} description={description}
    trigger={<button className={'button ' + (danger ? 'danger' : 'secondary')}>{label}</button>}>
    <ErrorNotice error={mutation.error} /><form noValidate onSubmit={form.handleSubmit(data => mutation.mutate(data.reason.trim()))}>
      {reasonRequired && <Field label="Lý do xử lý" name="action-reason" error={form.formState.errors.reason?.message}><textarea id="action-reason" rows={3} maxLength={2000} aria-invalid={!!form.formState.errors.reason} {...form.register('reason', { validate: value => Boolean(value.trim()) || 'Nhập lý do xử lý.' })} /></Field>}
      <div className="dialog-actions"><button type="button" className="button secondary" onClick={() => setOpen(false)} disabled={mutation.isPending}>Hủy</button><button type="submit" className={'button ' + (danger ? 'danger' : 'primary')} disabled={mutation.isPending}>{mutation.isPending ? 'Đang xử lý…' : label}</button></div>
    </form></Modal>;
}
export function MutationForm({ submit, children, onSuccess, button = 'Lưu' }: { submit: (data: FormData) => Promise<unknown>; children: ReactNode; onSuccess: () => void; button?: string }) {
  const mutation = useMutation({ mutationFn: submit, onSuccess });
  return <form onSubmit={e => { e.preventDefault(); mutation.mutate(new FormData(e.currentTarget)); }}><ErrorNotice error={mutation.error} />{children}<Submit pending={mutation.isPending}>{button}</Submit></form>;
}
