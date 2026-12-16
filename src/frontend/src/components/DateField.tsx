import { lazy, Suspense, useState, type ComponentProps } from 'react';
import { CalendarDays } from 'lucide-react';
import { Modal } from './ui';
import { displayDate } from '../lib/dates';
import './date-field.css';

const Calendar = lazy(() => import('./VietnameseCalendar'));

interface Props extends Pick<ComponentProps<'input'>, 'name' | 'id' | 'aria-invalid' | 'aria-describedby' | 'onBlur' | 'ref'> {
  label: string; withTime?: boolean; value?: string; defaultValue?: string; onChange?: (value: string) => void;
}

export function DateField({ label, value, defaultValue, onChange, withTime = false, ...props }: Props) {
  const [open, setOpen] = useState(false);
  const [local, setLocal] = useState(defaultValue || '');
  const text = displayDate(value ?? local);
  const update = onChange || setLocal;
  const title = 'Chọn ' + label.toLowerCase();
  return <div className="date-control">
    <input {...props} type="text" autoComplete="off" placeholder={withTime ? 'ngày/tháng/năm giờ:phút' : 'ngày/tháng/năm'}
      value={text} onChange={event => update(event.target.value)} />
    <Modal open={open} onOpenChange={setOpen} title={title} description={withTime ? 'Giờ Việt Nam, theo đồng hồ 24 giờ.' : 'Chọn một ngày trên lịch.'}
      trigger={<button className="icon-button" type="button" aria-label={title}><CalendarDays aria-hidden="true" size={19} /></button>}>
      {open && <Suspense fallback={<p role="status">Đang mở lịch…</p>}>
        <Calendar text={text} withTime={withTime} select={date => { update(displayDate(date)); setOpen(false); }} />
      </Suspense>}
    </Modal>
  </div>;
}
