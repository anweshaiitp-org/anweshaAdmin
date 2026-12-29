'use client';

import React, { useState } from 'react';
import QRCode from 'react-qr-code';
import toast from 'react-hot-toast';
import { FaEnvelope, FaTelegramPlane, FaWhatsapp } from 'react-icons/fa';
import { FaXTwitter } from 'react-icons/fa6';
import { FiExternalLink, FiShare2 } from 'react-icons/fi';
import type { FormType } from '@/types/fest';
import { CopyButton } from '@/components/ui/Details';
import Dialog from '@/components/ui/Dialog';
import IconButton from '@/components/ui/IconButton';
import { control } from '@/components/ui/styles';
import CouponLinkPicker from './CouponLinkPicker';
import { getPublicFormUrl } from './formLink';

interface ShareFormModalProps {
  onClose: () => void;
  form: { form_id: string; form_type?: FormType; title?: string; event_name?: string };
}

export default function ShareFormModal({ onClose, form }: ShareFormModalProps) {
  const [coupon, setCoupon] = useState('');
  const base = getPublicFormUrl(form.form_id);
  const url = coupon ? `${base}?coupon=${encodeURIComponent(coupon)}` : base;
  const title = form.title || form.event_name || 'Event registration';
  const text = `Register for ${title} at Anwesha '27!`;
  const enc = encodeURIComponent;

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title, text, url });
      else { await navigator.clipboard.writeText(url); toast.success('Link copied.'); }
    } catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) toast.error('The link could not be shared.');
    }
  };

  return (
    <Dialog title="Share the form" description={title} onClose={onClose}>
      <div className="space-y-4">
        {form.form_type === 'GROUP' && <CouponLinkPicker formId={form.form_id} value={coupon} onChange={setCoupon} />}
        <div className="flex items-center gap-1">
          <input readOnly aria-label="Link" value={url} onFocus={(event) => event.target.select()} className={`${control} min-w-0 flex-1 font-mono text-xs`} />
          <CopyButton value={url} label="Copy link" />
        </div>
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <div className="rounded-lg border border-line bg-white p-3"><QRCode value={url} size={132} /></div>
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            <IconButton icon={FaWhatsapp} label="WhatsApp" external href={`https://api.whatsapp.com/send?text=${enc(`${text}\n\n${url}`)}`} />
            <IconButton icon={FaTelegramPlane} label="Telegram" external href={`https://t.me/share/url?url=${enc(url)}&text=${enc(text)}`} />
            <IconButton icon={FaXTwitter} label="X" external href={`https://twitter.com/intent/tweet?text=${enc(`${text} #Anwesha27`)}&url=${enc(url)}`} />
            <IconButton icon={FaEnvelope} label="Email" external href={`mailto:?subject=${enc(`Registration link: ${title}`)}&body=${enc(`Hello,\n\nYou can register for ${title} at Anwesha '27 here:\n\n${url}\n\nRegards,\nAnwesha Team`)}`} />
            <IconButton icon={FiShare2} label="Other apps" onClick={() => void share()} />
            <IconButton icon={FiExternalLink} label="Open the form" external href={url} />
          </div>
        </div>
      </div>
    </Dialog>
  );
}
