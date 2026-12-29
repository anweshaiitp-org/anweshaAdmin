export const TICKET_FORMATS = ['png', 'jpg', 'pdf'] as const;
export type TicketFormat = (typeof TICKET_FORMATS)[number];

const save = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Later, because some phones only start reading the file after the click
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The ticket could not be saved'))), type, quality));

/** JPG has no transparency: without this the cut corners of the ticket turn black. */
const onWhite = (canvas: HTMLCanvasElement) => {
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  const context = copy.getContext('2d');
  if (!context) throw new Error('The ticket could not be saved');
  context.fillStyle = '#FFFFFF';
  context.fillRect(0, 0, copy.width, copy.height);
  context.drawImage(canvas, 0, 0);
  return copy;
};

/** Saves the ticket as it is on the screen. The PDF is one page with the ticket across the width of an A4 sheet. */
export const downloadTicket = async (canvas: HTMLCanvasElement, anweshaId: string, format: TicketFormat) => {
  const filename = `anwesha-ticket-${anweshaId.replace(/[^\w-]/g, '') || 'pass'}.${format}`;
  if (format === 'png') return save(await toBlob(canvas, 'image/png'), filename);
  const flat = onWhite(canvas);
  if (format === 'jpg') return save(await toBlob(flat, 'image/jpeg', 0.95), filename);

  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const width = 190;
  doc.addImage(flat.toDataURL('image/jpeg', 0.95), 'JPEG', 10, 10, width, (width * canvas.height) / canvas.width);
  save(doc.output('blob'), filename);
};
