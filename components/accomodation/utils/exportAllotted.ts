import toast from 'react-hot-toast';
import type { FestAccommodationRequest } from '@/types/accommodation';
import { fmtDate } from './styles';

const today = () => new Date().toISOString().slice(0, 10);

export function exportToCSV(list: FestAccommodationRequest[]) {
  if (list.length === 0) return toast.error('No allotted students to export');
  const toastId = toast.loading('Exporting to CSV...');
  try {
    const headers = [
      'Anwesha ID',
      'Full Name',
      'Email',
      'Phone',
      'College',
      'Gender',
      'Room Type',
      'Room Number',
      'Hostel Address',
      'Source',
      'Order ID',
      'Payment Status',
      'Allotted At',
      'Email Notified At'
    ];
    const rows = list.map((r) => [
      `"${r.anwesha_id}"`,
      `"${r.full_name.replace(/"/g, '""')}"`,
      `"${r.email_id}"`,
      `"${r.phone_number || ''}"`,
      `"${(r.college_name || '').replace(/"/g, '""')}"`,
      `"${r.gender || ''}"`,
      `"${r.accommodation_variant === 'PRO' ? 'Pro (Premium)' : 'Basic'}"`,
      `"${r.room_number || r.room_id || 'N/A'}"`,
      `"${(r.room_address || '').replace(/"/g, '""')}"`,
      `"${r.source}"`,
      `"${r.order_id || ''}"`,
      `"${r.accommodation_status}"`,
      `"${r.room_allotted_at ? new Date(r.room_allotted_at).toLocaleString() : 'N/A'}"`,
      `"${r.room_notified_at ? new Date(r.room_notified_at).toLocaleString() : 'Not Yet'}"`
    ]);
    const csv = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `anwesha_allotted_students_${today()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Exported successfully as CSV', { id: toastId });
  } catch {
    toast.error('Failed to export CSV', { id: toastId });
  }
}

export async function exportToPDF(list: FestAccommodationRequest[]) {
  if (list.length === 0) return toast.error('No allotted students to export');
  const toastId = toast.loading('Generating PDF report...');
  try {
    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable')
    ]);
    const doc = new jsPDF('landscape');
    doc.setFontSize(20);
    doc.setTextColor(13, 148, 136);
    doc.text('Anwesha 2027 - Accommodation Allotment Report', 14, 20);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleString()} | Total Allotted: ${list.length}`, 14, 28);

    autoTable(doc, {
      startY: 34,
      head: [['#', 'Anwesha ID', 'Name', 'Email / Phone', 'College', 'Type', 'Gender', 'Room', 'Hostel', 'Notified']],
      body: list.map((r, i) => [
        i + 1,
        r.anwesha_id,
        r.full_name,
        `${r.email_id}\n${r.phone_number || ''}`,
        r.college_name || '-',
        r.accommodation_variant === 'PRO' ? 'Pro' : 'Basic',
        r.gender || '-',
        r.room_number || r.room_id || '-',
        r.room_address || '-',
        r.room_notified_at ? fmtDate(r.room_notified_at) : 'Pending'
      ]),
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [13, 148, 136], textColor: [255, 255, 255], fontStyle: 'bold' }
    });
    doc.save(`anwesha_accommodation_allotment_${today()}.pdf`);
    toast.success('Exported successfully as PDF', { id: toastId });
  } catch (err) {
    console.error(err);
    toast.error('Failed to generate PDF', { id: toastId });
  }
}
