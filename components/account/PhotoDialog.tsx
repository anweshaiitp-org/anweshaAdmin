'use client';

import React, { useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';
import toast from 'react-hot-toast';
import Dialog from '@/components/ui/Dialog';
import { primary, secondary } from '@/components/ui/styles';
import { errorText } from '@/lib/format';
import { getProfileUploadUrl, updateUserProfile, uploadPhotoToS3 } from '@/lib/userService';

const MAX_SIDE = 800;

const cut = async (source: string, area: Area): Promise<File> => {
  const image = new Image();
  image.src = source;
  await image.decode();
  const side = Math.min(area.width, MAX_SIDE);
  const canvas = document.createElement('canvas');
  canvas.width = side;
  canvas.height = side;
  canvas.getContext('2d')?.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, side, side);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  if (!blob) throw new Error('This picture cannot be used.');
  return new File([blob], 'profile_photo.jpg', { type: 'image/jpeg' });
};

export default function PhotoDialog({ source, onClose, onDone }: { source: string; onClose: () => void; onDone: () => void }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!area) return;
    setBusy(true);
    try {
      const file = await cut(source, area);
      const { uploadUrl, fileKey } = await getProfileUploadUrl(file.name, file.type);
      await uploadPhotoToS3(uploadUrl, file);
      await updateUserProfile({ profile_photo: fileKey });
      toast.success('Photo saved.');
      onDone();
    } catch (err) {
      toast.error(errorText(err, 'The photo could not be saved.'));
      setBusy(false);
    }
  };
  return (
    <Dialog
      title="Profile photo"
      onClose={onClose}
      busy={busy}
      footer={<><button type="button" onClick={onClose} disabled={busy} className={secondary}>Cancel</button><button type="button" onClick={() => void save()} disabled={busy || !area} className={primary}>{busy ? 'Saving' : 'Save'}</button></>}
    >
      <div className="relative h-72 overflow-hidden rounded-lg bg-black"><Cropper image={source} crop={crop} zoom={zoom} aspect={1} cropShape="round" showGrid={false} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, pixels) => setArea(pixels)} /></div>
      <label className="mt-4 flex items-center gap-3 text-sm">Zoom<input type="range" min={1} max={3} step={0.1} value={zoom} onChange={(event) => setZoom(Number(event.target.value))} className="flex-1 accent-[var(--accent)]" /></label>
    </Dialog>
  );
}
