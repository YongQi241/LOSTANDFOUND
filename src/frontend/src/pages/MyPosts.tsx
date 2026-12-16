import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import type { Claim, Post } from '../lib/types';
import { claimStatus, dateTime } from '../lib/types';
import { Badges, Notice, Pagination, StatePanel } from '../components/ui';

const decisionReasons = new Map([
  ['OTHER_CLAIM_ACCEPTED', 'Chủ bài đã chấp nhận một yêu cầu khác.'],
  ['OWNER_RESOLVED', 'Chủ bài đã tự giải quyết.'],
  ['OWNER_DELETED', 'Bài đăng đã được đóng.'],
  ['POST_REMOVED', 'Bài đăng đã được đóng.'],
  ['OWNER_BANNED', 'Yêu cầu đã bị hủy vì tài khoản chủ bài bị khóa.'],
  ['CLAIMANT_BANNED', 'Yêu cầu đã bị hủy vì tài khoản người gửi bị khóa.'],
]);

export function MyPosts() {
  const [page, setPage] = useState(1); const location = useLocation();
  const posts = useQuery({ queryKey: ['my-posts', page], queryFn: () => api<Post[]>('/me/posts?page=' + page) });
  return <section className="container content-page"><div className="page-heading heading-row"><div><h1>Bài đăng của tôi</h1><p>Theo dõi bài đăng và xử lý yêu cầu nhận đồ.</p></div><Link className="button primary" to="/posts/new"><Plus size={18} aria-hidden="true" />Đăng bài</Link></div>
    {location.state?.success && <Notice>{location.state.success}</Notice>}
    {posts.isPending ? <StatePanel loading title="Đang tải bài đăng…" /> : posts.error ? <StatePanel title="Chưa tải được bài đăng" detail={errorMessage(posts.error)} retry={() => posts.refetch()} /> : !posts.data?.length ? <StatePanel title="Bạn chưa có bài đăng nào" detail="Đăng thông tin món đồ để cộng đồng cùng giúp tìm lại."><Link className="button primary" to="/posts/new">Đăng bài đầu tiên</Link></StatePanel> : <>
      <div className="managed-posts">{posts.data.map(post => <article key={post.post_id} className="list-card"><div><Badges post={post} /><h2><Link to={'/my-posts/' + post.post_id}>{post.title}</Link></h2><p className="muted">{dateTime(post.incident_at)}</p></div><div className="row-actions"><Link className="button secondary" to={'/posts/' + post.post_id + '/claims'}>Xem yêu cầu</Link>{post.status === 'ACTIVE' && <Link className="button secondary" to={'/posts/' + post.post_id + '/edit'}>Sửa bài</Link>}</div></article>)}</div><Pagination page={page} setPage={setPage} hasNext={posts.data.length === 20} />
    </>}
  </section>;
}
export function MyClaims() {
  const [page, setPage] = useState(1);
  const claims = useQuery({ queryKey: ['my-claims', 'page', page], queryFn: () => api<Claim[]>('/me/claims?page=' + page) });
  return <section className="container content-page"><div className="page-heading"><h1>Yêu cầu của tôi</h1><p>Theo dõi phản hồi từ những chủ bài bạn đã liên hệ.</p></div>
    {claims.isPending ? <StatePanel loading title="Đang tải yêu cầu…" /> : claims.error ? <StatePanel title="Chưa tải được yêu cầu" detail={errorMessage(claims.error)} retry={() => claims.refetch()} /> : !claims.data?.length ? <StatePanel title="Chưa có yêu cầu nào" detail="Tìm bài đăng phù hợp và gửi thông tin để chủ bài xác minh."><Link to="/" className="button primary">Tìm đồ</Link></StatePanel> : <>
      <div className="managed-posts">{claims.data.map(claim => <article className="list-card" key={claim.claim_id}><div><span className={'badge ' + (claim.status === 'ACCEPTED' ? 'found' : 'status')}>{claimStatus[claim.status]}</span><h2>{claim.claim_message || 'Yêu cầu nhận đồ'}</h2><p className="muted">Đã gửi {dateTime(claim.submitted_at)}</p>{claim.decision_reason && <p>{decisionReasons.get(claim.decision_reason) ?? claim.decision_reason}</p>}</div>{claim.decision_reason !== 'OWNER_BANNED' && <Link className="button secondary" to={'/posts/' + claim.post_id}>Xem bài đăng</Link>}</article>)}</div><Pagination page={page} setPage={setPage} hasNext={claims.data.length === 20} />
    </>}
  </section>;
}
