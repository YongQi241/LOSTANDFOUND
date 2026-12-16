import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Flag, ImageIcon, LockKeyhole, MapPin } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { invalidatePost, useCatalogue } from '../lib/queries';
import type { Claim, Contact, Post } from '../lib/types';
import { dateTime, incidentLabel, reportReasons } from '../lib/types';
import { BackLink, Badges, ErrorNotice, Field, Modal, Notice, StatePanel, Submit } from '../components/ui';
import { ConfirmAction } from '../components/actions';
import { SignedImage } from '../components/SignedImage';
import { AdminPostOwner } from '../components/AdminPostOwner';

export function ContactBox({ path, label = 'Thông tin liên hệ' }: { path: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const result = useQuery({ queryKey: ['contact', path], queryFn: () => api<Contact>(path), enabled: open, retry: false, gcTime: 0, staleTime: 0 });
  return <div className="contact-box"><h3><LockKeyhole size={19} aria-hidden="true" />{label}</h3>
    {!open ? <button className="button secondary" onClick={() => setOpen(true)}>Xem liên hệ</button> : result.isPending ? <p role="status">Đang kiểm tra liên hệ…</p> : result.error ? <ErrorNotice error={result.error} /> : result.data && <p className="contact-value">{result.data.contact_kind === 'PHONE' ? 'Điện thoại' : 'Thư điện tử'}: {result.data.contact_value}</p>}
  </div>;
}
function ClaimDialog({ post, onSuccess }: { post: Post; onSuccess: () => void }) {
  const [open, setOpen] = useState(false); const [error, setError] = useState<unknown>(); const [fileError, setFileError] = useState('');
  const form = useForm<{ security_answer: string; claim_message: string; evidence: FileList }>();
  const evidenceName = form.watch('evidence')?.[0]?.name;
  return <Modal open={open} onOpenChange={next => {
    setOpen(next);
    if (!next) { form.resetField('evidence'); setFileError(''); }
  }} title={post.post_type === 'FOUND' ? 'Gửi yêu cầu nhận đồ' : 'Thông báo đã nhặt được đồ'}
    description="Chủ bài sẽ xem thông tin bạn gửi để xác minh. Liên hệ chỉ mở khi yêu cầu được chấp nhận."
    trigger={<button className="button primary">{post.post_type === 'FOUND' ? 'Đây là đồ của tôi' : 'Tôi đã nhặt được'}</button>}>
    <ErrorNotice error={error} /><form noValidate onSubmit={form.handleSubmit(async data => {
      setError(null); setFileError(''); const image = data.evidence?.[0];
      if (image && (!['image/jpeg', 'image/png'].includes(image.type) || image.size < 1 || image.size > 5242880)) { setFileError('Chọn ảnh JPG/PNG không quá 5 MB.'); return; }
      if (post.post_type === 'LOST' && !data.claim_message?.trim() && !image) { form.setError('claim_message', { message: 'Nhập mô tả nơi nhặt hoặc chọn một ảnh bằng chứng.' }, { shouldFocus: true }); return; }
      try {
        const payload = post.post_type === 'FOUND' ? { security_answer: data.security_answer.trim() } : { claim_message: data.claim_message?.trim() || null };
        const body = new FormData(); body.set('payload', JSON.stringify(payload)); if (image) body.append('evidence', image);
        await api('/posts/' + post.post_id + '/claims', { method: 'POST', body }); setOpen(false); form.reset(); onSuccess();
      } catch (e) { setError(e); }
    })}>
      {post.post_type === 'FOUND' ? <Field label={post.verification_question || 'Câu trả lời xác minh'} name="security_answer" error={form.formState.errors.security_answer?.message}><textarea id="security_answer" rows={3} maxLength={2000} aria-invalid={!!form.formState.errors.security_answer} {...form.register('security_answer', { validate: value => Boolean(value?.trim()) || 'Nhập câu trả lời xác minh.' })} /></Field> :
        <Field label="Mô tả nơi nhặt được" name="claim_message" error={form.formState.errors.claim_message?.message}><textarea id="claim_message" rows={3} maxLength={3000} aria-invalid={!!form.formState.errors.claim_message} {...form.register('claim_message')} /></Field>}
      <div className="field">
        <label htmlFor="evidence">Ảnh bằng chứng (không bắt buộc)</label>
        <div className="upload-zone">
          <strong>{evidenceName ? 'Đổi ảnh' : 'Chọn ảnh'}</strong>
          <span aria-live="polite">{evidenceName || 'Chưa chọn ảnh'}</span>
          <input id="evidence" className="file-picker" type="file" accept="image/jpeg,image/png" title={evidenceName || 'Chọn ảnh'}
            aria-invalid={!!fileError} aria-describedby={fileError ? 'evidence-hint evidence-error' : 'evidence-hint'} {...form.register('evidence')} />
        </div>
        <small id="evidence-hint">Tối đa 1 ảnh JPG hoặc PNG, dung lượng tối đa 5 MB.</small>
        {fileError && <span id="evidence-error" role="alert" className="field-error">{fileError}</span>}
      </div>
      <div className="dialog-actions"><Submit pending={form.formState.isSubmitting}>Gửi yêu cầu</Submit></div>
    </form></Modal>;
}
function ReportDialog({ post, onSuccess }: { post: Post; onSuccess: () => void }) {
  const [open, setOpen] = useState(false); const [error, setError] = useState<unknown>();
  const form = useForm<{ reason: string; detail_message: string }>({ defaultValues: { reason: 'SPAM', detail_message: '' } });
  return <Modal open={open} onOpenChange={setOpen} title="Báo cáo vi phạm" description="Hãy cho biết lý do để quản trị viên xem xét bài đăng này."
    trigger={<button className="button secondary"><Flag size={18} aria-hidden="true" />Báo cáo vi phạm</button>}>
    <ErrorNotice error={error} /><form noValidate onSubmit={form.handleSubmit(async data => {
      setError(null); if (data.reason === 'OTHER' && !data.detail_message.trim()) { form.setError('detail_message', { message: 'Nhập mô tả cho lý do khác.' }, { shouldFocus: true }); return; }
      try { await api('/posts/' + post.post_id + '/reports', { method: 'POST', body: { reason: data.reason, detail_message: data.detail_message.trim() || null } }); setOpen(false); onSuccess(); } catch (e) { setError(e); }
    })}>
      <Field label="Lý do báo cáo" name="report-reason"><select id="report-reason" {...form.register('reason')}>{Object.entries(reportReasons).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></Field>
      <Field label="Ghi chú" name="report-detail" error={form.formState.errors.detail_message?.message}><textarea id="report-detail" rows={3} maxLength={2000} {...form.register('detail_message')} /></Field><Submit pending={form.formState.isSubmitting}>Gửi báo cáo</Submit>
    </form></Modal>;
}
export function PostDetail({ managed = false }: { managed?: boolean }) {
  const { id } = useParams(); const { actor } = useAuth(); const location = useLocation(); const navigate = useNavigate(); const catalogue = useCatalogue(); const client = useQueryClient();
  const [selected, setSelected] = useState(0); const [notice, setNotice] = useState('');
  const post = useQuery({ queryKey: [managed ? 'managed-post' : 'post', id], queryFn: context => api<Post>((managed ? '/me/posts/' : '/posts/') + id, { signal: managed ? context.signal : undefined, anonymous: !managed }), staleTime: 40000 });
  const own = useQuery({ queryKey: ['managed-post', id], queryFn: () => api<Post>('/me/posts/' + id), enabled: Boolean(actor) && !managed, retry: false });
  const isOwner = managed || Boolean(own.data);
  const mine = useQuery({ queryKey: ['my-claims', id], queryFn: () => api<Claim[]>('/me/claims?post_id=' + id), enabled: Boolean(actor) && !isOwner });
  const pending = mine.data?.some(c => c.status === 'PENDING'); const accepted = mine.data?.some(c => c.status === 'ACCEPTED');
  const ownerClaims = useQuery({ queryKey: ['post-claims', id], queryFn: () => api<Claim[]>('/posts/' + id + '/claims'), enabled: Boolean(actor) && isOwner });
  const acceptedClaim = ownerClaims.data?.find(c => c.status === 'ACCEPTED' && c.claimant_status !== 'BANNED' && c.claimant_verified !== false);
  const changed = () => { void invalidatePost(client, id); };
  if (post.isPending) return <StatePanel loading title="Đang mở bài đăng…" />;
  if (post.error || !post.data) return <StatePanel title="Bài đăng không còn tồn tại" detail={errorMessage(post.error)} retry={() => post.refetch()}><Link to="/" className="button secondary">Về trang chủ</Link></StatePanel>;
  const p = post.data; const images = p.images || []; const campus = catalogue.campuses.find(c => c.campus_id === p.campus_id);
  return <section className="container detail-page"><BackLink to={managed ? '/my-posts' : location.state?.returnTo || '/'} children={managed ? 'Bài đăng của tôi' : 'Kết quả tìm kiếm'} />
    {(notice || location.state?.success) && <Notice>{notice || location.state.success}</Notice>}
    <div className="detail-grid"><div className="gallery"><div className="main-photo">{images[selected] ? <SignedImage key={images[selected].image_id} src={images[selected].url} alt={p.title} retry={() => post.refetch()} /> : <div className="image-placeholder"><ImageIcon size={64} aria-hidden="true" /><span>Chưa có ảnh vật phẩm</span></div>}</div>
      {images.length > 1 && <div className="thumbnails" role="group" aria-label="Ảnh vật phẩm">{images.map((image, i) => <button key={image.image_id} className={i === selected ? 'active' : ''} aria-label={'Xem ảnh ' + (i + 1)} aria-pressed={i === selected} onClick={() => setSelected(i)}><img src={image.url} alt={'Ảnh ' + (i + 1)} /></button>)}</div>}
    </div><article className="detail-summary"><Badges post={p} /><h1>{p.title}</h1><p className="detail-location"><MapPin size={19} aria-hidden="true" />{campus?.label || 'Cơ sở trường'}</p><dl className="post-facts"><div><dt>Danh mục</dt><dd>{catalogue.categories.find(c => c.category_id === p.category_id)?.label || 'Danh mục đã lưu'}</dd></div><div><dt>{incidentLabel[p.post_type]}</dt><dd>{dateTime(p.incident_at)}</dd></div>{p.location_detail && <div><dt>Vị trí</dt><dd>{p.location_detail}</dd></div>}{p.reward_amount != null && <div><dt>Hậu tạ</dt><dd>{Number(p.reward_amount).toLocaleString('vi-VN')} đ</dd></div>}</dl>
      {actor?.role === 'ADMIN' && <AdminPostOwner key={p.post_id} postId={p.post_id} />}
      {p.description && <div className="post-description"><h2>Mô tả</h2><p>{p.description}</p></div>}
      {p.status === 'RESOLVED' && (accepted || acceptedClaim) ? <ContactBox path={isOwner ? '/claims/' + acceptedClaim?.claim_id + '/contact' : '/posts/' + id + '/contact'} label={isOwner ? 'Liên hệ người nhận đồ' : 'Liên hệ chủ bài'} /> : <div className="privacy-note"><LockKeyhole size={22} aria-hidden="true" /><span>{actor?.role === 'ADMIN' ? 'Email trường dùng để xác định chủ bài. Thông tin liên hệ riêng chỉ hiển thị cho hai bên khi yêu cầu nhận đồ được chấp nhận.' : 'Thông tin liên hệ đang ẩn. Hai bên thấy liên hệ khi một yêu cầu nhận đồ được chấp nhận.'}</span></div>}
      <div className="detail-actions">{actor && isOwner ? <><Link className="button secondary" to={'/posts/' + id + '/claims'}>Xem yêu cầu nhận đồ</Link>{p.status === 'ACTIVE' && <><Link className="button secondary" to={'/posts/' + id + '/edit'}>Sửa bài</Link><ConfirmAction label="Đánh dấu đã giải quyết" title="Đánh dấu đã giải quyết?" description="Các yêu cầu đang chờ sẽ bị từ chối. Thao tác này không mở thông tin liên hệ." action={() => api('/posts/' + id + '/resolve', { method: 'POST' })} onSuccess={changed} /><ConfirmAction label="Xóa bài" title="Xóa bài đăng?" description="Bài sẽ được ẩn và các yêu cầu đang chờ sẽ bị hủy." danger action={() => api('/posts/' + id, { method: 'DELETE' })} onSuccess={() => { changed(); navigate('/my-posts', { replace: true, state: { success: 'Đã xóa bài đăng.' } }); }} /></>}</> : <>
        {p.status === 'ACTIVE' && (actor ? pending ? <Notice>Bạn đã gửi yêu cầu cho bài này.</Notice> : <ClaimDialog post={p} onSuccess={() => { setNotice('Đã gửi yêu cầu. Chủ bài sẽ xem xét thông tin của bạn.'); void client.invalidateQueries({ queryKey: ['my-claims'] }); }} /> : <Link className="button primary" to={'/login?returnTo=' + encodeURIComponent('/posts/' + id)}>{p.post_type === 'FOUND' ? 'Đây là đồ của tôi' : 'Tôi đã nhặt được'}</Link>)}
        {actor ? <ReportDialog post={p} onSuccess={() => { setNotice('Đã gửi báo cáo. Cảm ơn bạn giúp cộng đồng an toàn hơn.'); changed(); }} /> : <Link className="button secondary" to={'/login?returnTo=' + encodeURIComponent('/posts/' + id)}>Đăng nhập để báo cáo</Link>}
      </>}</div>
    </article></div>
  </section>;
}
