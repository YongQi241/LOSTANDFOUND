import { useQuery, type QueryClient } from '@tanstack/react-query';
import { api } from './api';
import type { Campus, Category } from './types';
import { campusOptions, categoryOptions } from './catalogue';

// A decision can change both the post status and several pending claims.
export function invalidatePost(client: QueryClient, id: string | undefined) {
  return client.invalidateQueries({ predicate: ({ queryKey: [group, key] }) =>
    ['posts', 'my-posts', 'my-claims', 'moderation', 'admin-categories'].includes(String(group)) ||
    (key === id && ['post', 'managed-post', 'post-claims', 'moderation-case'].includes(String(group))),
  });
}

export function useCatalogue() {
  // Let remounted screens reuse in-flight public catalogue requests.
  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/categories', { anonymous: true }), select: categoryOptions, staleTime: 60000 });
  const campuses = useQuery({ queryKey: ['campuses'], queryFn: () => api<Campus[]>('/campuses', { anonymous: true }), select: campusOptions, staleTime: 60000 });
  return { categories: categories.data || [], campuses: campuses.data || [],
    loading: categories.isPending || campuses.isPending, error: categories.error || campuses.error,
    retry: () => Promise.all([categories, campuses].filter(query => query.isError).map(query => query.refetch())) };
}
