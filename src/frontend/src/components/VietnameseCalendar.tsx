import { useId, useState } from 'react';
import { DayPicker } from 'react-day-picker';
import { vi } from 'react-day-picker/locale';
import 'react-day-picker/style.css';
import { parseDate, vietnamDate } from '../lib/dates';

const pad = (n: number) => String(n).padStart(2, '0');
const dayText = (date: Date) => [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
const monthText = (date: Date) => 'Tháng ' + (date.getMonth() + 1) + ' năm ' + date.getFullYear();
const timeOptions = (count: number) => Array.from({ length: count }, (_, i) => <option key={i}>{pad(i)}</option>);

export default function VietnameseCalendar({ text, withTime, select }: {
  text: string; withTime: boolean; select: (value: string) => void;
}) {
  const id = useId();
  const now = vietnamDate();
  const initial = parseDate(text, withTime) || now;
  const [day, setDay] = useState(() => new Date(initial.slice(0, 10) + 'T12:00:00'));
  const [hour, setHour] = useState(initial.slice(11, 13));
  const [minute, setMinute] = useState(initial.slice(14, 16));
  return <div className="vi-calendar">
    <DayPicker mode="single" required locale={vi} weekStartsOn={1} defaultMonth={day} selected={day}
      onSelect={value => withTime ? setDay(value) : select(dayText(value))}
      formatters={{ formatCaption: monthText, formatWeekdayName: date => ['CN','T2','T3','T4','T5','T6','T7'][date.getDay()] }}
      labels={{ labelNav: () => 'Chuyển tháng', labelPrevious: () => 'Tháng trước', labelNext: () => 'Tháng sau',
        labelGrid: monthText, labelDayButton: (date, status) => date.toLocaleDateString('vi-VN', { dateStyle: 'full' }) +
          (status.selected ? ', đã chọn' : '') + (dayText(date) === now.slice(0, 10) ? ', hôm nay' : '') }}
      today={new Date(now.slice(0, 10) + 'T12:00:00')} />
    {withTime && <div className="time-choice">
      <div><label htmlFor={id + '-hour'}>Giờ</label>
        <select id={id + '-hour'} value={hour} onChange={e => setHour(e.target.value)}>{timeOptions(24)}</select></div>
      <div><label htmlFor={id + '-minute'}>Phút</label>
        <select id={id + '-minute'} value={minute} onChange={e => setMinute(e.target.value)}>{timeOptions(60)}</select></div>
      <button type="button" className="button primary" onClick={() => select(dayText(day) + 'T' + hour + ':' + minute)}>Xác nhận</button>
    </div>}
  </div>;
}
