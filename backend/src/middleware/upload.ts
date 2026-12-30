import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import path from 'path';
import multer from 'multer';

export const MAX_UPLOAD_FILE_SIZE = 5 * 1024 * 1024;

export interface AllowedImageType {
  extensions: readonly string[];
  signature: (data: Buffer) => boolean;
}

export const ALLOWED_IMAGE_TYPES: Record<string, AllowedImageType> = {
  'image/png': {
    extensions: ['.png'],
    signature: (data) => data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')),
  },
  'image/jpeg': {
    extensions: ['.jpg', '.jpeg'],
    signature: (data) => data.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex')),
  },
  'image/webp': {
    extensions: ['.webp'],
    signature: (data) =>
      data.subarray(0, 4).toString() === 'RIFF' &&
      data.subarray(8, 12).toString() === 'WEBP',
  },
};

export class UnsupportedImageTypeError extends Error {
  readonly status = 415;

  constructor(message = 'Only PNG, JPEG and WebP images are allowed.') {
    super(message);
    this.name = 'UnsupportedImageTypeError';
  }
}

export const SAFE_IMAGE_PATH_PATTERN = /^\/[a-z0-9_-]+\.(png|jpe?g|webp)$/i;

const uploadSingleImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_FILE_SIZE, files: 1, fields: 0 },
  fileFilter: (_req: Request, file: multer.File, callback: multer.FileFilterCallback) => {
    const type = ALLOWED_IMAGE_TYPES[file.mimetype];
    if (!type || !type.extensions.includes(path.extname(file.originalname).toLowerCase())) {
      callback(new UnsupportedImageTypeError());
      return;
    }
    callback(null, true);
  },
}).single('image');

export function isPermanentImageStorageEnabled(): boolean {
  return (
    process.env.NODE_ENV === 'production' ||
    process.env.RENDER === 'true' ||
    [
      process.env.CLOUDINARY_CLOUD_NAME,
      process.env.CLOUDINARY_API_KEY,
      process.env.CLOUDINARY_API_SECRET,
    ].some(Boolean)
  );
}

export function generateImageFilename(mimetype: string): string {
  const type = ALLOWED_IMAGE_TYPES[mimetype];
  return randomUUID() + type.extensions[0];
}

export function handleImageUpload(req: Request, res: Response, next: NextFunction): void {
  uploadSingleImage(req, res, (error: unknown) => {
    if (error) {
      if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({ error: 'Images must be 5 MB or smaller.' });
        return;
      }
      if (error instanceof UnsupportedImageTypeError) {
        res.status(415).json({ error: 'Only PNG, JPEG and WebP images are allowed.' });
        return;
      }
      res.status(400).json({ error: 'Invalid image upload.' });
      return;
    }

    if (!req.file) {
      res.status(400).json({ error: 'An image file is required.' });
      return;
    }

    const type = ALLOWED_IMAGE_TYPES[req.file.mimetype];
    if (!type || !type.signature(req.file.buffer)) {
      res.status(415).json({ error: 'File contents do not match the image type.' });
      return;
    }

    next();
  });
}

// Never expose the whole uploads directory or serve active formats such as HTML and SVG.
export function safeImageHeaders(req: Request, res: Response, next: NextFunction): void {
  if (!SAFE_IMAGE_PATH_PATTERN.test(req.path)) {
    res.status(404).end();
    return;
  }
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'Content-Disposition': 'inline',
  });
  next();
}
