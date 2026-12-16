import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { DateField } from '../components/DateField';
import { parseDate, vietnamDate } from '../lib/dates';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LockKeyhole, Upload, X } from 'lucide-react';
import { api, errorMessage, UserFacingError } from '../lib/api';
import { useCatalogue } from '../lib/queries';
import { incidentLabel, type Claim, type Post, type PostEditDetails, type PostImage } from '../lib/types';
import { BackLink, ErrorNotice, Field, StatePanel, Submit } from '../components/ui';

const schema = z.object({
  post_type: z.enum(['LOST', 'FOUND']), title: z.string().trim().min(1, 'Nhập tiêu đề.').max(200, 'Tiêu đề tối đa 200 ký tự.'),
  category_id: z.uuid('Chọn danh mục.'), campus_id: z.uuid('Chọn cơ sở.'),
  incident_at: z.string().min(1, 'Chọn thời gian mất hoặc nhặt.')
    .transform(value => parseDate(value, true)).refine(Boolean, 'Nhập đúng ngày/tháng/năm và giờ:phút.')
    .refine(v => Number.isFinite(Date.parse(v + ':00+07:00')) && Date.parse(v + ':00+07:00') <= Date.now(), 'Thời gian không được ở tương lai.'),
  description: z.string().max(10000, 'Tối đa 10.000 ký tự.'), location_detail: z.string().max(1000, 'Tối đa 1.000 ký tự.'),
  verification_question: z.string().max(1000, 'Tối đa 1.000 ký tự.'), contact_value: z.string().trim().refine(v => /^\d{10}$/.test(v) || z.email().safeParse(v).success, 'Nhập số điện thoại 10 chữ số hoặc địa chỉ thư điện tử hợp lệ.'),
  reward_amount: z.string().refine(v => !v || Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 9999999999.99, 'Hậu tạ phải là số không âm.'),
  private_identifier: z.string().max(2000, 'Tối đa 2.000 ký tự.'), storage_location: z.string().max(2000, 'Tối đa 2.000 ký tự.'),
}).refine(v => v.post_type !== 'FOUND' || v.verification_question.trim(), { path: ['verification_question'], message: 'Nhập câu hỏi xác minh.' });
type Values = z.infer<typeof schema>;

function FilePreview({ file, remove }: { file: File; remove: () => void }) {
  const [url, setUrl] = useState('');
  useEffect(() => { const value = URL.createObjectURL(file); setUrl(value); return () => URL.revokeObjectURL(value); }, [file]);
  return <div className="upload-preview"><img src={url || undefined} alt={file.name} /><button type="button" className="icon-button" aria-label={'Gỡ ảnh ' + file.name} onClick={remove}><X size={17} /></button><small>{file.name}</small></div>;
}
export function PostForm() {
  const { id } = useParams(); const editing = Boolean(id); const navigate = useNavigate(); const client = useQueryClient();
  const catalogue = useCatalogue(); const [files, setFiles] = useState<File[]>([]); const [existing, setExisting] = useState<PostImage[]>([]);
  const [imageError, setImageError] = useState(''); const [error, setError] = useState<unknown>(); const loaded = useRef('');
  const post = useQuery({ queryKey: ['managed-post', id], queryFn: () => api<Post>('/me/posts/' + id), enabled: editing, retry: false });
  const details = useQuery({
    queryKey: ['post-edit-details', id],
    queryFn: ({ signal }) => api<PostEditDetails>('/me/posts/' + id + '/edit-details', { signal }),
    enabled: editing && post.data?.status === 'ACTIVE', gcTime: 0, staleTime: 0, retry: false, refetchOnWindowFocus: false,
  });
  const claims = useQuery({ queryKey: ['post-claims', id], queryFn: () => api<Claim[]>('/posts/' + id + '/claims'), enabled: editing, retry: false });
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { post_type: 'LOST', title: '', category_id: '', campus_id: '', incident_at: '', description: '', location_detail: '', verification_question: '', contact_value: '', reward_amount: '', private_identifier: '', storage_location: '' } });
  const { reset } = form;
  useEffect(() => {
    if (!post.data || !details.data || loaded.current === post.data.post_id) return;
    const p = post.data; loaded.current = p.post_id;
    reset({
      post_type: p.post_type, title: p.title, category_id: p.category_id, campus_id: p.campus_id,
      incident_at: vietnamDate(new Date(p.incident_at)), description: p.description || '', location_detail: p.location_detail || '',
      verification_question: p.verification_question || '', reward_amount: p.reward_amount == null ? '' : String(p.reward_amount),
      contact_value: details.data.contact_value, private_identifier: details.data.private_identifier ?? '',
      storage_location: details.data.storage_location ?? '',
    });
    setExisting(p.images || []); setFiles([]);
  }, [post.data, details.data, reset]);
  const type = form.watch('post_type'); const pendingClaims = claims.data?.some(c => c.status === 'PENDING');
  function addImages(selected: File[]) {
    if (existing.length + files.length + selected.length > 5) { setImageError('Chọn tối đa 5 ảnh.'); return; }
    if (selected.some(f => !['image/jpeg', 'image/png'].includes(f.type) || f.size < 1 || f.size > 5242880)) { setImageError('Chỉ nhận JPG/PNG, mỗi ảnh tối đa 5 MB.'); return; }
    setImageError(''); setFiles(current => [...current, ...selected]);
  }
  async function submit(values: Values) {
    setError(null);
    if (type === 'FOUND' && existing.length + files.length < 1) { setImageError('Bài nhặt được cần ít nhất 1 ảnh.'); document.getElementById('images')?.focus(); return; }
    try {
      const payload = {
        post_type: values.post_type, title: values.title, campus_id: values.campus_id, category_id: values.category_id,
        incident_at: new Date(values.incident_at + ':00+07:00').toISOString(),
        description: values.description.trim() || null, location_detail: values.location_detail.trim() || null,
        verification_question: type === 'FOUND' ? values.verification_question.trim() : null,
        reward_amount: type === 'LOST' && values.reward_amount ? Number(values.reward_amount) : null,
        contact: { kind: /^\d{10}$/.test(values.contact_value) ? 'PHONE' : 'EMAIL', value: values.contact_value },
        private_identifier: type === 'LOST' ? values.private_identifier.trim() || null : null,
        storage_location: type === 'FOUND' ? values.storage_location.trim() || null : null,
      };
      const body = new FormData(); body.set('payload', JSON.stringify(payload));
      if (editing && existing.length) {
        const refreshed = await api<Post>('/me/posts/' + id);
        const retained = await Promise.all(existing.map(async image => {
          const latest = refreshed.images?.find(i => i.image_id === image.image_id);
          if (!latest) throw new UserFacingError('Ảnh đã thay đổi. Vui lòng tải lại trang trước khi lưu.');
          const response = await fetch(latest.url);
          if (!response.ok) throw new UserFacingError('Chưa tải được ảnh đã lưu. Vui lòng thử lại.');
          const blob = await response.blob(); return new File([blob], 'retained-' + image.position + (image.mime_type === 'image/png' ? '.png' : '.jpg'), { type: image.mime_type });
        }));
        retained.forEach(file => body.append('images', file));
      }
      files.forEach(file => body.append('images', file));
      const saved = await api<Post>(editing ? '/posts/' + id : '/posts', { method: editing ? 'PUT' : 'POST', body });
      await Promise.all(['posts', 'my-posts', 'admin-categories'].map(group => client.invalidateQueries({ queryKey: [group] })));
      client.removeQueries({ queryKey: ['post', saved.post_id] });
      client.removeQueries({ queryKey: ['managed-post', saved.post_id] });
      navigate('/posts/' + saved.post_id, { state: { success: editing ? 'Đã cập nhật bài đăng.' : 'Đã đăng bài thành công.', managed: true } });
    } catch (e) { setError(e); }
  }
  if (editing && post.isPending || catalogue.loading) return <StatePanel loading title="Đang chuẩn bị biểu mẫu…" />;
  if (post.error || catalogue.error) return <StatePanel title="Chưa mở được biểu mẫu đăng bài" detail={errorMessage(post.error || catalogue.error)} retry={() => { if (editing) void post.refetch(); void catalogue.retry(); }} />;
  if (editing && post.data?.status !== 'ACTIVE') return <StatePanel title="Bài đăng hiện chỉ được xem" detail="Chỉ có thể sửa bài đang mở."><Link className="button secondary" to="/my-posts">Về bài đăng của tôi</Link></StatePanel>;
  if (editing && details.isPending) return <StatePanel loading title="Đang tải thông tin liên hệ…" />;
  if (editing && details.error) return <StatePanel title="Chưa tải được thông tin để sửa bài" detail={errorMessage(details.error)} retry={details.refetch} />;
  const errors = form.formState.errors;
  const field = (name: keyof Values) => ({ id: name, 'aria-invalid': Boolean(errors[name]), 'aria-describedby': errors[name] ? name + '-error' : undefined, ...form.register(name) });
  return <section className="container form-page"><BackLink to={editing ? '/my-posts' : '/'} /><div className="page-heading"><h1>{editing ? 'Sửa bài đăng' : 'Đăng bài'}</h1><p>Bài hiển thị ngay sau khi đăng.</p></div>
    <ErrorNotice error={error} />
    <form noValidate onSubmit={form.handleSubmit(submit)}>
      <fieldset className="segmented" disabled={editing}><legend className="sr-only">Loại bài đăng</legend>{[['LOST', 'Tôi mất đồ'], ['FOUND', 'Tôi nhặt được']].map(([value, label]) => <label key={value} className={type === value ? 'selected' : ''}><input type="radio" value={value} {...form.register('post_type')} />{label}</label>)}</fieldset>
      {Object.keys(errors).length > 0 && <div className="notice error" role="alert">Còn {Object.keys(errors).length} ô cần sửa. Kiểm tra các thông báo bên dưới.</div>}
      <section className="form-card"><h2>Đồ vật</h2>
        <Field label="Tiêu đề" name="title" error={errors.title?.message}><input {...field('title')} placeholder="Ví dụ: Ví da màu đen" maxLength={200} /></Field>
        <div className="form-columns three"><Field label="Danh mục" name="category_id" error={errors.category_id?.message}><select {...field('category_id')}><option value="">Chọn danh mục</option>{catalogue.categories.map(c => <option key={c.category_id} value={c.category_id}>{c.label}</option>)}</select></Field>
          <Field label="Cơ sở" name="campus_id" error={errors.campus_id?.message}><select {...field('campus_id')}><option value="">Chọn cơ sở</option>{catalogue.campuses.map(c => <option key={c.campus_id} value={c.campus_id}>{c.label}</option>)}</select></Field>
          <Field label={incidentLabel[type]} name="incident_at" error={errors.incident_at?.message}><Controller name="incident_at" control={form.control} render={({ field: control }) =>
            <DateField {...control} id="incident_at" label={incidentLabel[type]} withTime aria-invalid={!!errors.incident_at}
              aria-describedby={errors.incident_at ? 'incident_at-error' : undefined} />} /></Field></div>
        <Field label="Vị trí (không bắt buộc)" name="location_detail" error={errors.location_detail?.message}><input {...field('location_detail')} placeholder="Ví dụ: Căng-tin khu B" maxLength={1000} /></Field>
        <Field label="Mô tả (không bắt buộc)" name="description" error={errors.description?.message}><textarea {...field('description')} rows={4} placeholder="Màu sắc, đặc điểm dễ nhận biết" maxLength={10000} /></Field>
        {type === 'LOST' && <Field label="Hậu tạ (không bắt buộc, VNĐ)" name="reward_amount" error={errors.reward_amount?.message}><input type="number" min="0" step="1000" {...field('reward_amount')} /></Field>}
      </section>
      <section className="form-card"><h2>Ảnh {type === 'LOST' && <small>(không bắt buộc)</small>}</h2><div className="upload-zone" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); addImages(Array.from(e.dataTransfer.files)); }}>
        <Upload size={30} aria-hidden="true" /><label htmlFor="images"><strong>Chọn ảnh</strong> hoặc kéo thả vào đây</label><input id="images" title="Chọn ảnh" type="file" className="file-picker" accept="image/jpeg,image/png" multiple aria-describedby="image-hint image-error" onChange={e => { addImages(Array.from(e.target.files || [])); e.target.value = ''; }} /></div>
        <p id="image-hint" className="muted small">{type === 'FOUND' ? 'Cần 1–5 ảnh.' : 'Cho phép 0–5 ảnh.'} JPG hoặc PNG, mỗi ảnh không quá 5 MB.</p><p id="image-error" className="field-error" role={imageError ? 'alert' : undefined}>{imageError}</p>
        <div className="upload-previews">{existing.map(image => <div className="upload-preview" key={image.image_id}><img src={image.url} alt={'Ảnh đã lưu ' + image.position} /><button type="button" className="icon-button" aria-label={'Gỡ ảnh đã lưu ' + image.position} onClick={() => setExisting(values => values.filter(i => i.image_id !== image.image_id))}><X size={17} /></button></div>)}{files.map((file, i) => <FilePreview key={file.name + file.lastModified + i} file={file} remove={() => setFiles(values => values.filter((_, n) => n !== i))} />)}</div>
      </section>
      <section className="form-card"><h2>Xác minh và liên hệ</h2>
        {type === 'FOUND' && <Field label="Câu hỏi xác minh" name="verification_question" error={errors.verification_question?.message} hint={pendingClaims ? 'Không thể đổi câu hỏi khi đang có yêu cầu chờ xử lý.' : 'Người nhận đồ phải trả lời câu này để bạn xác minh.'}><input {...field('verification_question')} readOnly={Boolean(pendingClaims)} maxLength={1000} /></Field>}
        <Field label="Thông tin liên hệ" name="contact_value" error={errors.contact_value?.message} hint="Số điện thoại 10 chữ số hoặc địa chỉ thư điện tử hợp lệ."><input {...field('contact_value')} placeholder="0901234567 hoặc ten@example.com" autoComplete="off" /></Field>
        {type === 'FOUND' ? <Field label="Nơi giữ đồ (riêng tư, không bắt buộc)" name="storage_location" error={errors.storage_location?.message}><input {...field('storage_location')} /></Field> : <Field label="Đặc điểm nhận dạng kín (không bắt buộc)" name="private_identifier" error={errors.private_identifier?.message}><textarea {...field('private_identifier')} rows={2} /></Field>}
        <div className="privacy-note"><LockKeyhole size={20} aria-hidden="true" />Liên hệ được giữ kín, chỉ mở cho hai bên khi một yêu cầu nhận đồ được chấp nhận.</div>
      </section><div className="form-actions"><Link className="button secondary" to={editing ? '/my-posts' : '/'}>Hủy</Link><Submit pending={form.formState.isSubmitting}>{editing ? 'Lưu thay đổi' : 'Đăng bài'}</Submit></div>
    </form></section>;
}
