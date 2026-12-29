'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useUnsaved } from '@/hooks/useUnsaved';
import { useParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { FiCheckCircle, FiUploadCloud } from 'react-icons/fi';
import { useAccess } from '@/context/AccessContext';
import { useCaResource } from '@/hooks/useCaResource';
import { useGoBack } from '@/hooks/useGoBack';
import { fetchUserFullProfile, getAdminDocumentUploadUrl, submitManualUserDocuments, uploadFileToStorage } from '@/lib/userService';
import { errorText } from '@/lib/format';
import { IdCardStatus } from '@/components/ui/Badge';
import Field from '@/components/ui/Field';
import PageHeader from '@/components/ui/PageHeader';
import Section from '@/components/ui/Section';
import { control, primary, secondary } from '@/components/ui/styles';

const MAX_BYTES = 5 * 1024 * 1024;
const input = `${control} w-full`;
interface Kind { accept: string; fits: (file: File) => boolean; wrong: string }
const PHOTO: Kind = { accept: '.png,.jpg,.jpeg', fits: (file) => /^image\/(png|jpe?g)$/i.test(file.type) || /\.(png|jpe?g)$/i.test(file.name), wrong: 'Choose a PNG or JPG picture.' };
const PDF: Kind = { accept: '.pdf', fits: (file) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name), wrong: 'Choose a PDF file.' };

function FilePicker({ label, kind, file, onPick }: { label: string; kind: Kind; file: File | null; onPick: (file: File | null) => void }) {
  const [over, setOver] = useState(false);
  const picture = useMemo(() => (file && kind === PHOTO ? URL.createObjectURL(file) : ''), [file, kind]);
  useEffect(() => () => { if (picture) URL.revokeObjectURL(picture); }, [picture]);
  const take = (chosen?: File) => {
    if (!chosen) return;
    if (!kind.fits(chosen)) toast.error(kind.wrong);
    else if (chosen.size > MAX_BYTES) toast.error('The file is larger than 5 MB.');
    else onPick(chosen);
  };
  return (
    <label
      onDragOver={(event) => { event.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => { event.preventDefault(); setOver(false); take(event.dataTransfer.files[0]); }}
      className={`flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-center text-sm transition-colors focus-within:border-accent ${over ? 'border-accent bg-accent-soft' : 'border-line-strong hover:bg-surface-2'}`}
    >
      <input type="file" accept={kind.accept} onChange={(event) => { take(event.target.files?.[0]); event.target.value = ''; }} className="sr-only" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {picture ? <img src={picture} alt="" className="max-h-40 rounded-md" /> : file ? <FiCheckCircle size={22} className="text-emerald-600" aria-hidden /> : <FiUploadCloud size={22} className="text-ink-3" aria-hidden />}
      <span className={`font-medium [overflow-wrap:anywhere] ${file ? '' : 'needed'}`}>{file ? file.name : label}</span>
      <span className="text-xs text-ink-3">{file ? 'Click to choose another file' : `${kind === PDF ? 'PDF' : 'PNG or JPG'}, up to 5 MB`}</span>
    </label>
  );
}

export default function UploadDocumentPage() {
  const userId = decodeURIComponent(String(useParams()?.userId || ''));
  const goBack = useGoBack(`/admin/users/${encodeURIComponent(userId)}`);
  const { can } = useAccess();
  const mayRead = can('users:details');
  const { data: person } = useCaResource<{ full_name?: string; id_card_status?: string; college_id_number?: string } | null>(`doc-${userId}-${mayRead}`, async () => (mayRead ? (await fetchUserFullProfile<{ profile: { full_name?: string; id_card_status?: string; college_id_number?: string } }>(userId)).data?.profile || null : null), null);
  const [typedCollege, setCollege] = useState<string | null>(null);
  const [aadhaar, setAadhaar] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [pdf, setPdf] = useState<File | null>(null);
  const [step, setStep] = useState('');
  const [problem, setProblem] = useState('');
  useUnsaved(!step && Boolean(photo || pdf || aadhaar));
  const college = typedCollege ?? person?.college_id_number ?? '';

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const digits = aadhaar.replace(/[\s-]/g, '');
    if (!/^\d{12}$/.test(digits)) { setProblem('An Aadhaar number has 12 digits.'); return; }
    if (!photo || !pdf) { setProblem(photo ? 'Choose the Aadhaar PDF.' : 'Choose the picture of the college ID.'); return; }
    setProblem('');
    try {
      setStep('Sending the college ID');
      const collegeUpload = await getAdminDocumentUploadUrl(userId, 'college_id', photo.type || (/\.png$/i.test(photo.name) ? 'image/png' : 'image/jpeg'), photo.name);
      await uploadFileToStorage(collegeUpload.uploadUrl, photo);
      setStep('Sending the Aadhaar card');
      const aadhaarUpload = await getAdminDocumentUploadUrl(userId, 'aadhar_id', 'application/pdf', pdf.name);
      await uploadFileToStorage(aadhaarUpload.uploadUrl, pdf);
      setStep('Saving');
      await submitManualUserDocuments(userId, { college_id_number: college.trim(), college_id_file_key: collegeUpload.fileKey, aadhar_id_number: digits, aadhar_id_file_key: aadhaarUpload.fileKey });
      toast.success('Documents saved and verified.');
      goBack();
    } catch (err) {
      setProblem(errorText(err, 'The documents could not be saved.'));
      setStep('');
    }
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-4xl space-y-5">
      <PageHeader title="Add ID documents" description={<>{person?.full_name || 'This person'} is verified as soon as you save. No email is sent.</>} actions={person && <IdCardStatus value={person.id_card_status} />} />
      {problem && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2.5 text-sm text-rose-800 dark:bg-rose-500/10 dark:text-rose-300">{problem}</p>}
      <div className="grid gap-5 md:grid-cols-2">
        <Section title="College ID"><div className="space-y-4"><FilePicker label="Choose the picture" kind={PHOTO} file={photo} onPick={setPhoto} /><Field title="College ID or roll number" needed><input required value={college} onChange={(event) => setCollege(event.target.value)} className={input} /></Field></div></Section>
        <Section title="Aadhaar card"><div className="space-y-4"><FilePicker label="Choose the PDF" kind={PDF} file={pdf} onPick={setPdf} /><Field title="Aadhaar number" needed><input required inputMode="numeric" autoComplete="off" maxLength={14} value={aadhaar} onChange={(event) => setAadhaar(event.target.value)} className={input} /></Field></div></Section>
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={goBack} disabled={Boolean(step)} className={secondary}>Cancel</button>
        <button type="submit" disabled={Boolean(step)} className={primary}>{step || 'Save and verify'}</button>
      </div>
    </form>
  );
}
