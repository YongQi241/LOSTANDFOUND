import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2, University } from 'lucide-react';
import { api } from '../lib/api';
import { BackLink, ErrorNotice, Field, Submit } from '../components/ui';

const schema = z.object({ university_name: z.string().trim().min(1, 'Nhập tên trường.').max(200), email_domain: z.string().trim().toLowerCase().regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+edu\.vn$/, 'Nhập tên miền .edu.vn, không có ký tự @.'),
  contact_name: z.string().trim().min(1, 'Nhập tên người liên hệ.').max(150), contact_email: z.email('Nhập email hợp lệ.').max(254), notes: z.string().max(3000),
  campuses: z.array(z.object({ name: z.string().trim().min(1, 'Nhập tên cơ sở.').max(150), address: z.string().trim().min(1, 'Nhập địa chỉ.').max(1000) })).min(1).max(20),
}).refine(value => new Set(value.campuses.map(c => c.name.toLowerCase())).size === value.campuses.length, { path: ['campuses'], message: 'Tên các cơ sở không được trùng nhau.' });
type Values = z.infer<typeof schema>;
export function SchoolRequest() {
  const [result, setResult] = useState<string>(); const [error, setError] = useState<unknown>();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { university_name: '', email_domain: '', contact_name: '', contact_email: '', notes: '', campuses: [{ name: '', address: '' }] } });
  const campuses = useFieldArray({ control: form.control, name: 'campuses' }); const errors = form.formState.errors;
  if (result) return <section className="container narrow"><div className="form-card centered"><University size={48} aria-hidden="true" /><h1>Đã gửi đề nghị thêm trường</h1><p>Kết quả xét duyệt sẽ được gửi đến email liên hệ bạn đã cung cấp.</p><p className="muted">Mã yêu cầu</p><p className="request-code">{result}</p><BackLink /></div></section>;
  return <section className="container form-page"><BackLink /><div className="page-heading"><h1>Đề nghị thêm trường</h1><p>Mở rộng cộng đồng tìm đồ đến trường đại học của bạn.</p></div><ErrorNotice error={error} />
    <form noValidate onSubmit={form.handleSubmit(async input => { setError(null); try { const response = await api<{ request_id: string }>('/school-requests', { method: 'POST', body: { ...input, notes: input.notes.trim() || null }, anonymous: true }); setResult(response.request_id); } catch (e) { setError(e); } })}>
      <section className="form-card"><h2>Thông tin trường</h2><Field label="Tên trường" name="university_name" error={errors.university_name?.message}><input id="university_name" aria-invalid={!!errors.university_name} {...form.register('university_name')} /></Field><Field label="Tên miền email sinh viên" name="email_domain" hint="Ví dụ: student.hcmus.edu.vn. Không bao gồm @." error={errors.email_domain?.message}><input id="email_domain" aria-invalid={!!errors.email_domain} {...form.register('email_domain')} /></Field></section>
      <section className="form-card"><h2>Các cơ sở</h2>{(errors.campuses?.root?.message || errors.campuses?.message) && <p className="field-error" role="alert">{errors.campuses.root?.message || errors.campuses.message}</p>}{campuses.fields.map((campus, i) => <div className="campus-entry" key={campus.id}><h3>Cơ sở {i + 1}</h3><div className="form-columns"><Field label="Tên cơ sở" name={'campus-name-' + i} error={errors.campuses?.[i]?.name?.message}><input id={'campus-name-' + i} {...form.register(`campuses.${i}.name`)} /></Field><Field label="Địa chỉ" name={'campus-address-' + i} error={errors.campuses?.[i]?.address?.message}><input id={'campus-address-' + i} {...form.register(`campuses.${i}.address`)} /></Field></div>{campuses.fields.length > 1 && <button type="button" className="link-button danger-text" onClick={() => campuses.remove(i)}><Trash2 size={16} aria-hidden="true" />Gỡ cơ sở {i + 1}</button>}</div>)}<button className="button secondary" type="button" disabled={campuses.fields.length >= 20} onClick={() => campuses.append({ name: '', address: '' })}><Plus size={18} aria-hidden="true" />Thêm cơ sở</button></section>
      <section className="form-card"><h2>Người liên hệ</h2><div className="form-columns"><Field label="Họ tên người liên hệ" name="contact_name" error={errors.contact_name?.message}><input id="contact_name" autoComplete="name" {...form.register('contact_name')} /></Field><Field label="Email liên hệ" name="contact_email" error={errors.contact_email?.message}><input id="contact_email" type="email" autoComplete="email" {...form.register('contact_email')} /></Field></div><Field label="Ghi chú (không bắt buộc)" name="notes" error={errors.notes?.message}><textarea id="notes" rows={3} {...form.register('notes')} /></Field></section><div className="form-actions"><Submit pending={form.formState.isSubmitting}>Gửi đề nghị</Submit></div>
    </form></section>;
}
