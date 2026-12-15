import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, errorMessage } from '../lib/api';
import type { AdminOwner } from '../lib/types';
import { StatePanel } from './ui';

export function OwnerInfo({ owner }: { owner: AdminOwner }) {
  return <div className="admin-owner">
    <h3>Thông tin chủ bài</h3>
    <p>Chủ bài: {owner.full_name} · {owner.status === 'BANNED' ? 'Đã khóa' : owner.is_verified ? 'Đã xác minh' : 'Chưa xác minh'}</p>
    <p>Thư điện tử của trường: <strong>{owner.university_email}</strong></p>
  </div>;
}

export function AdminPostOwner({ postId }: { postId: string }) {
  const [open, setOpen] = useState(false);
  const owner = useQuery({ queryKey: ['admin-post-owner', postId], enabled: open, retry: false, gcTime: 0, staleTime: 0,
    queryFn: ({ signal }) => api<AdminOwner>('/admin/posts/' + postId + '/owner', { signal }) });
  return <div className="spaced">
    <button className="button secondary compact" aria-expanded={open} onClick={() => setOpen(!open)}>
      {open ? 'Ẩn thông tin chủ bài' : 'Xem thông tin chủ bài'}
    </button>
    {open && (owner.isPending ? <p role="status">Đang tải thông tin…</p> : owner.error ?
      <StatePanel title="Chưa tải được thông tin chủ bài" detail={errorMessage(owner.error)} retry={owner.refetch} /> :
      <OwnerInfo owner={owner.data} />)}
  </div>;
}
