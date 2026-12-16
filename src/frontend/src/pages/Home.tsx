import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { ImageIcon, MapPin, Search, SlidersHorizontal } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useCatalogue } from '../lib/queries';
import type { ListedPost } from '../lib/types';
import { dateTime } from '../lib/types';
import { Badges, Pagination, StatePanel } from '../components/ui';
import { SignedImage } from '../components/SignedImage';
import { DateField } from '../components/DateField';
import { parseDate } from '../lib/dates';

function PostCard({ post, campus, returnTo, refresh }: {
  post: ListedPost; campus: string; returnTo: string; refresh: () => Promise<unknown>;
}) {
  const image = post.cover_image;
  return <article className="post-card"><Link to={'/posts/' + post.post_id} state={{ returnTo }} className="card-link">
    <div className="card-photo">{image ? <SignedImage key={image.image_id} src={image.url} alt={post.title} lazy retry={refresh} /> : <ImageIcon size={44} strokeWidth={1} aria-hidden="true" />}</div>
    <div className="card-body"><Badges post={post} /><h2>{post.title}</h2><p><MapPin size={15} aria-hidden="true" />{campus || 'Cơ sở trường'}</p><time dateTime={post.incident_at}>{dateTime(post.incident_at)}</time></div>
  </Link></article>;
}
export function Home() {
  const [params, setParams] = useSearchParams();
  const [rangeError, setRangeError] = useState(''); const catalogue = useCatalogue();
  const page = Math.max(1, Number(params.get('page') || 1) || 1);
  const queryString = params.toString();
  const posts = useQuery({
    queryKey: ['posts', queryString],
    // Reuse the first page across remounts, but cancel superseded searches.
    queryFn: context => api<ListedPost[]>('/posts?' + queryString, { signal: queryString ? context.signal : undefined, anonymous: true }),
    placeholderData: keepPreviousData,
  });
  // Expired images on the same page can share a single in-flight refresh.
  const refresh = () => posts.refetch({ cancelRefetch: false });
  const campusNames = new Map(catalogue.campuses.map(c => [c.campus_id, c.label]));
  const update = (key: string, value: string) => { const next = new URLSearchParams(params); if (value) next.set(key, value); else next.delete(key); next.delete('page'); setParams(next); };
  const clear = () => { setRangeError(''); setParams({}); };
  return <div className="home-page"><section className="hero container"><p className="eyebrow">KẾT NỐI CỘNG ĐỒNG ĐẠI HỌC</p><h1>Bạn đang tìm gì?</h1><p className="hero-copy">Đồ thất lạc ở các trường trong khu vực, cập nhật mỗi ngày.</p>
    <form className="search-bar" role="search" onSubmit={event => { event.preventDefault(); update('q', String(new FormData(event.currentTarget).get('q') || '').trim()); }}><Search size={25} aria-hidden="true" /><label className="sr-only" htmlFor="search">Tìm đồ thất lạc</label><input id="search" placeholder="Ví đen, thẻ sinh viên, tai nghe" name="q" key={params.get('q') || ''} defaultValue={params.get('q') || ''} maxLength={200} /><button className="button primary">Tìm</button></form>
  </section>
    <section className="container results-section" aria-label="Bài đăng tìm đồ"><div className="filter-bar"><div className="type-filters" role="group" aria-label="Loại bài đăng">
      {[['', 'Tất cả'], ['LOST', 'Mất đồ'], ['FOUND', 'Nhặt được']].map(([value, label]) => <button key={value} className={'chip' + ((params.get('post_type') || '') === value ? ' selected' : '')} aria-pressed={(params.get('post_type') || '') === value} onClick={() => update('post_type', value)}>{label}</button>)}</div>
      <div className="filter-selects"><label className="filter-select"><span className="sr-only">Lọc theo cơ sở</span><select aria-label="Lọc theo cơ sở" value={params.get('campus_id') || ''} onChange={e => update('campus_id', e.target.value)}><option value="">Cơ sở</option>{catalogue.campuses.map(c => <option key={c.campus_id} value={c.campus_id}>{c.label}</option>)}</select></label>
        <label className="filter-select"><span className="sr-only">Lọc theo danh mục</span><select aria-label="Lọc theo danh mục" value={params.get('category_id') || ''} onChange={e => update('category_id', e.target.value)}><option value="">Danh mục</option>{catalogue.categories.map(c => <option key={c.category_id} value={c.category_id}>{c.label}</option>)}</select></label>
        <details className="date-filter"><summary><SlidersHorizontal size={16} aria-hidden="true" />Thời gian</summary><form key={(params.get('start_date') || '') + (params.get('end_date') || '')} className="date-popover" onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); const start = String(data.get('start_date') || ''), end = String(data.get('end_date') || '');
          const from = parseDate(start), to = parseDate(end);
          if ((start && !from) || (end && !to)) { setRangeError('Nhập ngày hợp lệ theo dạng ngày/tháng/năm.'); return; } if (from && to && from > to) { setRangeError('Từ ngày phải trước hoặc bằng đến ngày.'); return; } const next = new URLSearchParams(params); for (const [key, value] of [['start_date', from], ['end_date', to]]) { if (value) next.set(key, value); else next.delete(key); } next.delete('page'); setRangeError(''); setParams(next); e.currentTarget.closest('details')?.removeAttribute('open'); }}>
          <div><label htmlFor="start_date">Từ ngày</label><DateField label="Từ ngày" id="start_date" name="start_date" defaultValue={params.get('start_date') || ''} /></div>
          <div><label htmlFor="end_date">Đến ngày</label><DateField label="Đến ngày" id="end_date" name="end_date" defaultValue={params.get('end_date') || ''} /></div>{rangeError && <p role="alert" className="field-error">{rangeError}</p>}<button className="button primary compact">Áp dụng</button><small>Theo ngày mất/nhặt đồ, giờ Việt Nam.</small></form></details></div>
      <button className="link-button clear-filters" onClick={clear}>Xóa bộ lọc</button></div>
      <div aria-live="polite">{catalogue.error && <p role="alert" className="field-error">Chưa tải được bộ lọc. <button className="link-button" onClick={() => { void catalogue.retry(); }}>Thử lại bộ lọc</button></p>}</div><div className="results-heading"><h2>{params.size ? 'Kết quả tìm kiếm' : 'Bài đăng mới nhất'}</h2><span aria-live="polite">{posts.isFetching ? 'Đang cập nhật…' : posts.data ? `${posts.data.length} bài trên trang này` : ''}</span></div>
      {posts.isPending ? <StatePanel loading title="Đang tìm đồ…" /> : posts.error ? <StatePanel title="Chưa tải được bài đăng" detail={errorMessage(posts.error)} retry={() => posts.refetch()} /> : !posts.data?.length ? <StatePanel title="Chưa có bài nào khớp" detail="Thử bỏ bớt bộ lọc hoặc dùng từ khóa ngắn hơn."><button className="button primary" onClick={clear}>Xóa bộ lọc</button></StatePanel> : <>
        <div className="post-grid" aria-busy={posts.isFetching}>{posts.data.map(post => <PostCard key={post.post_id} post={post} campus={campusNames.get(post.campus_id) || ''} returnTo={'/?' + queryString} refresh={refresh} />)}</div>
        <Pagination page={page} hasNext={posts.data.length === 20} setPage={value => { const next = new URLSearchParams(params); next.set('page', String(value)); setParams(next); }} />
      </>}
    </section>
  </div>;
}
