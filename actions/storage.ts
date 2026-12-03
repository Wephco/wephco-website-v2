'use server';

import { randomUUID } from 'crypto';
import { storage } from '@/firebase/firebaseConfig';

// Server actions accept bodies up to 10MB (next.config.ts); leave headroom for
// the multipart overhead.
const MAX_FILE_SIZE = 9 * 1024 * 1024;

// Only these folders can be written to from public (signed-out) forms.
const ALLOWED_FOLDERS: Record<string, (type: string) => boolean> = {
  properties: (type) => type.startsWith('image/'),
  'properties/pdfs': (type) => type === 'application/pdf',
};

/**
 * Uploads a file from a public form on the server, so visitors who aren't
 * signed in can still attach files. Expects FormData with `file` and `folder`.
 */
export async function uploadPublicFile(
  formData: FormData
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    const file = formData.get('file') as File | null;
    const folder = String(formData.get('folder') || '');

    if (!file || file.size === 0) {
      return { success: false, error: 'Please choose a file to upload.' };
    }

    const isAllowedType = ALLOWED_FOLDERS[folder];
    if (!isAllowedType) {
      return { success: false, error: 'This file can’t be uploaded here.' };
    }
    if (!isAllowedType(file.type || '')) {
      return {
        success: false,
        error:
          folder === 'properties/pdfs'
            ? `“${file.name}” isn’t a PDF. Please choose a PDF file.`
            : `“${file.name}” isn’t an image. Please choose a JPG, PNG or WebP file.`,
      };
    }
    if (file.size > MAX_FILE_SIZE) {
      return {
        success: false,
        error: `“${file.name}” is too large. Please choose a file under 9MB.`,
      };
    }

    const bucketName = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
    if (!bucketName) {
      console.error('uploadPublicFile: NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET is not set');
      return {
        success: false,
        error: 'File uploads are temporarily unavailable. Please try again later.',
      };
    }

    const bucket = storage.bucket(bucketName);
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${folder}/${Date.now()}_${sanitizedName}`;
    const downloadToken = randomUUID();

    await bucket.file(storagePath).save(Buffer.from(await file.arrayBuffer()), {
      resumable: false,
      contentType: file.type || 'application/octet-stream',
      metadata: {
        metadata: { firebaseStorageDownloadTokens: downloadToken },
      },
    });

    const url = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(
      storagePath
    )}?alt=media&token=${downloadToken}`;

    return { success: true, url };
  } catch (error) {
    console.error('Error uploading public file:', error);
    return {
      success: false,
      error: 'We couldn’t upload your file. Please try again.',
    };
  }
}
