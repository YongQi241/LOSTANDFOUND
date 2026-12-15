import type { Campus, Category } from './types';

const categoryNames = new Map([
  ['wallet', 'Ví tiền'],
  ['student card', 'Thẻ sinh viên'],
  ['electronics', 'Thiết bị điện tử'],
  ['keys', 'Chìa khóa'],
  ['other', 'Khác'],
]);
const campusNames = new Map([['development campus', 'Cơ sở thử nghiệm']]);
const order = new Intl.Collator('vi');

// Keep the API name for admin updates and use the Vietnamese label only in the UI.
function withLabels<T extends { name: string }>(items: T[], names: Map<string, string>) {
  return items.map(item => ({ ...item, label: names.get(item.name.trim().toLowerCase()) ?? item.name }))
    .sort((a, b) => order.compare(a.label, b.label));
}

export const categoryOptions = (items: Category[]) => withLabels(items, categoryNames);
export const campusOptions = (items: Campus[]) => withLabels(items, campusNames);
