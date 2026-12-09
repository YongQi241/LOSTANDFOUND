import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import type { Campus, Category, School } from './types';
export function useCatalogue() {
  const categories = useQuery({ queryKey: ['categories'], queryFn: ({ signal }) => api<Category[]>('/categories', { signal }), staleTime: 60000 });
  const campuses = useQuery({ queryKey: ['campuses'], queryFn: ({ signal }) => api<Campus[]>('/campuses', { signal }), staleTime: 60000 });
  const schools = useQuery({ queryKey: ['universities'], queryFn: ({ signal }) => api<School[]>('/universities', { signal }), staleTime: 60000 });
  return { categories: categories.data || [], campuses: campuses.data || [], schools: schools.data || [],
    loading: categories.isPending || campuses.isPending || schools.isPending, error: categories.error || campuses.error || schools.error,
    retry: () => Promise.all([categories.refetch(), campuses.refetch(), schools.refetch()]) };
}
