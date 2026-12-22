import { createContext, useContext, useSyncExternalStore, useEffect, useRef, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigate, useLocation } from 'react-router-dom';
import { api, getSession, saveSession, subscribeSession, ApiError } from './api';
import type { Actor, Session } from './types';
import { StatePanel } from '../components/ui';

const AuthContext = createContext<{ actor: Actor | null; loading: boolean; error: unknown; retry: () => unknown; login: (input: { email: string; password: string }) => Promise<Actor>; logout: () => Promise<void> }>({ actor: null, loading: false, error: null, retry: () => {}, login: async () => { throw new Error(); }, logout: async () => {} });
const profileQuery = (token?: string) => ({
  queryKey: ['profile', token], queryFn: () => api<Actor>('/auth/me'), staleTime: 30000, retry: false,
});
export function AuthProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(subscribeSession, getSession);
  const client = useQueryClient();
  const hadSession = useRef(Boolean(session));
  const profile = useQuery({ ...profileQuery(session?.access_token), enabled: Boolean(session) });
  useEffect(() => {
    if (hadSession.current && !session) {
      client.removeQueries({ predicate: query => !['posts', 'post', 'categories', 'campuses'].includes(String(query.queryKey[0])) });
    } else if (session && profile.error instanceof ApiError && [401, 403, 404].includes(profile.error.status)) {
      saveSession(null, profile.error.message);
    }
    hadSession.current = Boolean(session);
  }, [profile.error, session, client]);
  async function login(input: { email: string; password: string }) {
    const tokens = await api<Session>('/auth/login', { method: 'POST', body: input, anonymous: true });
    client.clear(); saveSession(tokens);
    try { return await client.fetchQuery(profileQuery(tokens.access_token)); }
    catch (error) { if (getSession()) saveSession(null); throw error; }
  }
  async function logout() {
    let warning = '';
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {
      warning = 'Đã đăng xuất trên trình duyệt này. Chưa thể xác nhận máy chủ đã kết thúc phiên.';
    } finally {
      saveSession(null, warning);
      client.clear();
    }
  }
  return <AuthContext.Provider value={{ actor: session ? profile.data || null : null, loading: Boolean(session) && profile.isPending, error: session ? profile.error : null, retry: () => profile.refetch(), login, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
export function Protected({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { actor, loading, error, retry } = useAuth(); const location = useLocation();
  if (loading) return <StatePanel title="Đang kiểm tra phiên đăng nhập…" loading />;
  if (error) return <StatePanel title="Chưa kiểm tra được phiên đăng nhập" detail="Máy chủ tạm thời chưa sẵn sàng. Vui lòng thử lại." retry={retry} />;
  if (!actor) return <Navigate to={'/login?returnTo=' + encodeURIComponent(location.pathname + location.search)} replace />;
  if (admin && actor.role !== 'ADMIN') return <StatePanel title="Bạn không có quyền vào trang quản trị" detail="Trang này chỉ dành cho quản trị viên." />;
  return children;
}
