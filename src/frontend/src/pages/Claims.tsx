import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { api, errorMessage } from '../lib/api';
import { invalidatePost } from '../lib/queries';
import type { Claim, Post } from '../lib/types';
import { claimStatus, dateTime } from '../lib/types';
import { BackLink, ErrorNotice, Field, Modal, Notice, StatePanel, Submit } from '../components/ui';
import { ConfirmAction } from '../components/actions';
import { ContactBox } from './PostDetail';

function Evidence({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const evidence = useQuery({ queryKey: ['evidence', id], queryFn: () => api<{ url: string }>('/claims/' + id + '/evidence'), enabled: open, retry: false, gcTime: 0, staleTime: 0 });
  return <Modal open={open} onOpenChange={setOpen} title="Bằng chứng nhận đồ" description="Ảnh chỉ dành cho chủ bài và người gửi yêu cầu." trigger={<button className="button secondary compact">Xem ảnh bằng chứng</button>}>
    {evidence.isPending ? <p role="status">Đang tải ảnh…</p> : evidence.error ? <Notice>Không có ảnh bằng chứng hoặc ảnh chưa sẵn sàng. Bạn vẫn có thể xem phần mô tả của yêu cầu.</Notice> : <img className="evidence-image" src={evidence.data?.url} alt="Bằng chứng người gửi cung cấp" />}
  </Modal>;
}
function Reject({ id, done }: { id: string; done: () => void }) {
  const [open, setOpen] = useState(false); const form = useForm<{ reason: string }>();
  const mutation = useMutation({ mutationFn: (reason: string) => api('/claims/' + id + '/decision', { method: 'POST', body: { action: 'REJECT', reason: reason.trim() || null } }), onSuccess: () => { setOpen(false); done(); } });
  return <Modal open={open} onOpenChange={setOpen} title="Từ chối yêu cầu?" description="Bài đăng vẫn tiếp tục mở cho những người khác." trigger={<button className="button secondary">Từ chối</button>}>
    <ErrorNotice error={mutation.error} /><form onSubmit={form.handleSubmit(data => mutation.mutate(data.reason || ''))}><Field label="Lý do (không bắt buộc)" name={'reject-' + id}><textarea id={'reject-' + id} rows={3} maxLength={2000} {...form.register('reason')} /></Field><Submit pending={mutation.isPending}>Từ chối yêu cầu</Submit></form>
  </Modal>;
}
export function Claims() {
  const { id } = useParams(); const client = useQueryClient(); const [notice, setNotice] = useState('');
  const post = useQuery({ queryKey: ['managed-post', id], queryFn: () => api<Post>('/me/posts/' + id), retry: false });
  const claims = useQuery({ queryKey: ['post-claims', id], queryFn: () => api<Claim[]>('/posts/' + id + '/claims'), retry: false });
  const done = () => { setNotice('Đã xử lý yêu cầu.'); void invalidatePost(client, id); };
  if (post.isPending || claims.isPending) return <StatePanel loading title="Đang tải yêu cầu nhận đồ…" />;
  if (post.error || claims.error || !post.data) return <StatePanel title="Không thể xem danh sách yêu cầu" detail={errorMessage(post.error || claims.error)} />;
  return <section className="container content-page narrow"><BackLink to="/my-posts">Bài đăng của tôi</BackLink><div className="page-heading"><h1>Yêu cầu nhận đồ</h1><p>{post.data.title}</p></div>{notice && <Notice>{notice}</Notice>}
    {post.data.verification_question && <div className="form-card"><h2>Câu hỏi xác minh</h2><p>{post.data.verification_question}</p></div>}
    {!claims.data?.length ? <StatePanel title="Chưa có yêu cầu nào" detail="Khi có người gửi yêu cầu, bạn sẽ xem thông tin xác minh tại đây." /> : <div className="claim-list">{claims.data.map(claim => <article className="form-card" key={claim.claim_id}>
      <div className="heading-row"><h2>{claim.claimant_name || 'Người gửi yêu cầu'}</h2><span className={'badge ' + (claim.status === 'ACCEPTED' ? 'found' : 'status')}>{claimStatus[claim.status]}</span></div><p className="muted small">{dateTime(claim.submitted_at)}</p>
      {claim.claimant_status === 'BANNED' ? <p className="badge lost">Tài khoản đã bị khóa</p> :
        claim.claimant_verified === false && <p className="badge status">Tài khoản chưa xác minh</p>}
      {claim.security_answer && <div className="answer-box"><h3>Câu trả lời xác minh</h3><p>{claim.security_answer}</p></div>}{claim.claim_message && <div className="answer-box"><h3>Mô tả nơi nhặt</h3><p>{claim.claim_message}</p></div>}
      {claim.has_evidence && <Evidence id={claim.claim_id} />}
      {claim.status === 'PENDING' && post.data?.status === 'ACTIVE' && <div className="row-actions spaced">{claim.claimant_status !== 'BANNED' && claim.claimant_verified !== false && <ConfirmAction label="Chấp nhận" title="Chấp nhận yêu cầu này?" description="Liên hệ sẽ mở cho hai bên. Bài chuyển sang đã giải quyết và các yêu cầu đang chờ khác sẽ bị từ chối. Bạn không thể hoàn tác quyết định này." action={() => api('/claims/' + claim.claim_id + '/decision', { method: 'POST', body: { action: 'ACCEPT' } })} onSuccess={done} />}<Reject id={claim.claim_id} done={done} /></div>}
      {claim.status === 'ACCEPTED' && claim.claimant_status !== 'BANNED' && claim.claimant_verified !== false && post.data?.status === 'RESOLVED' && <ContactBox path={'/claims/' + claim.claim_id + '/contact'} label="Liên hệ người nhận đồ" />}
    </article>)}</div>}
  </section>;
}
