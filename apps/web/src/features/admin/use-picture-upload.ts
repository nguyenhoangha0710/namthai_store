import { useState } from 'react';
import type { UploadedImage } from '../../shared/api/schema';
import { session } from '../auth/session.ts';
import { shrinkPicture } from './shrink-picture.ts';

type Progress = { readonly done: number; readonly total: number };

/** Sends pictures one by one, so a slow phone line carries a single upload at a time. */
export function usePictureUpload(onUploaded: (imageRef: string) => void) {
  const [progress, setProgress] = useState<Progress>();
  const [failed, setFailed] = useState<readonly string[]>([]);

  const upload = async (files: readonly File[]) => {
    const refused: string[] = [];
    setFailed([]);
    for (const [done, file] of files.entries()) {
      setProgress({ done, total: files.length });
      try {
        const body = await shrinkPicture(file);
        const { imageRef } = await session.send<UploadedImage>('/admin/images', {
          method: 'POST',
          body,
        });
        onUploaded(imageRef);
      } catch {
        refused.push(file.name);
      }
    }
    setProgress(undefined);
    setFailed(refused);
  };
  return { upload, progress, failed };
}

export type PictureUpload = ReturnType<typeof usePictureUpload>;
