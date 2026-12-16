import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import type { StudentAccount } from '../lib/types';
import { ConfirmAction } from '../components/actions';
import { Notice, Pagination, StatePanel } from '../components/ui';

function accountState(student: StudentAccount) {
  if (student.status === 'BANNED') return 'Đã khóa';
  if (student.login_locked_until && Date.parse(student.login_locked_until) > Date.now()) return 'Tạm khóa đăng nhập';
  return student.is_verified ? 'Đang hoạt động' : 'Chưa xác minh';
}

export function Students() {
  const client = useQueryClient();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState('');
  const students = useQuery({
    queryKey: ['admin-users', query, page], gcTime: 0, staleTime: 0, retry: false,
    queryFn: ({ signal }) => api<StudentAccount[]>('/admin/users?' + new URLSearchParams({ q: query, page: String(page) }), { signal }),
  });
  function banned(student: StudentAccount) {
    setNotice('Đã khóa tài khoản ' + student.full_name + '.');
    client.setQueryData<StudentAccount[]>(['admin-users', query, page], current =>
      current?.map(item => item.user_id === student.user_id ? { ...item, status: 'BANNED' } : item));
    void client.invalidateQueries();
  }
  return <>
    <div className="page-heading"><h1>Tài khoản sinh viên</h1><p>Tìm sinh viên để xem trạng thái hoặc khóa tài khoản.</p></div>
    <form role="search" className="student-search" onSubmit={e => {
      e.preventDefault();
      const value = String(new FormData(e.currentTarget).get('q') || '').trim();
      if (query === value && page === 1) void students.refetch();
      setQuery(value); setPage(1); setNotice('');
    }}>
      <label htmlFor="student-search">Tên, thư điện tử hoặc mã sinh viên</label>
      <div><input id="student-search" name="q" type="search" maxLength={254} placeholder="Nhập thông tin sinh viên" />
        <button className="button primary"><Search size={18} aria-hidden="true" />Tìm</button></div>
    </form>
    {notice && <Notice>{notice}</Notice>}
    {students.isPending ? <StatePanel title="Đang tìm sinh viên…" loading /> : students.error ?
      <StatePanel title="Chưa tải được danh sách" detail={errorMessage(students.error)} retry={students.refetch} /> :
      !students.data.length ? <StatePanel title="Không tìm thấy sinh viên" detail="Kiểm tra thông tin hoặc xóa từ khóa rồi tìm lại." /> :
      <ul className="student-list">{students.data.map(student => <li key={student.user_id}>
        <div><strong>{student.full_name}</strong><p>{student.university_email}</p>
          {student.student_id && <small>Mã sinh viên: {student.student_id}</small>}</div>
        <div className="student-state">
          <span className={'badge ' + (student.status === 'BANNED' ? 'lost' : 'status')}>{accountState(student)}</span>
          {student.status !== 'BANNED' && <ConfirmAction label="Khóa tài khoản" title={'Khóa tài khoản ' + student.full_name + '?'}
            description={student.university_email + ' sẽ bị đăng xuất. Các bài đăng sẽ bị ẩn, yêu cầu nhận đồ đang chờ sẽ bị hủy và bên còn lại sẽ nhận thông báo. Lịch sử được giữ lại.'}
            reasonRequired danger action={reason => api('/admin/users/' + student.user_id + '/ban', { method: 'POST', body: { reason } })}
            onSuccess={() => banned(student)} />}
        </div>
      </li>)}</ul>}
    {(page > 1 || students.data?.length === 20) && <Pagination page={page} setPage={setPage} hasNext={students.data?.length === 20} />}
  </>;
}
