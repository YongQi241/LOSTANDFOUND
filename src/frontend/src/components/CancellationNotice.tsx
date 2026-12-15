import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { ErrorNotice } from './ui';

type Cancellation = { notification_id: string; post_id: string; decision_reason: 'OWNER_BANNED' | 'CLAIMANT_BANNED' };

export function CancellationNotice({ userId }: { userId: string }) {
  const client = useQueryClient();
  const queryKey = ['claim-cancellations', userId];
  const notices = useQuery({ queryKey, gcTime: 0, retry: false, refetchInterval: 60000,
    queryFn: ({ signal }) => api<Cancellation[]>('/notifications/claim-cancellations', { signal }) });
  const read = useMutation({
    mutationFn: (id: string) => api('/notifications/' + id + '/read', { method: 'PATCH' }),
    onSuccess: () => client.invalidateQueries({ queryKey }),
  });
  const current = notices.data?.[0];
  if (!current) return null;
  const isOwner = current.decision_reason === 'CLAIMANT_BANNED';
  return <aside className="container cancellation-notice" aria-label="Thông báo yêu cầu nhận đồ">
    <p role="status">{isOwner ? 'Một yêu cầu nhận đồ đã bị hủy vì tài khoản người gửi bị khóa.' :
      'Yêu cầu nhận đồ của bạn đã bị hủy vì tài khoản chủ bài bị khóa.'}</p>
    <Link to={isOwner ? '/posts/' + current.post_id + '/claims' : '/my-claims'}>Xem yêu cầu</Link>
    <button className="link-button" disabled={read.isPending} onClick={() => read.mutate(current.notification_id)}>Đã đọc</button>
    <ErrorNotice error={read.error} />
  </aside>;
}
