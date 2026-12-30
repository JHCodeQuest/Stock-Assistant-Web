import express, { Router, Request, Response, NextFunction } from 'express';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { storeImage } from '../services/image-storage';
import { authenticate, requireRole } from '../middleware/auth';
import { uploadLimiter } from '../middleware/auth-rate-limit';
import {
  generateImageFilename,
  handleImageUpload,
  isPermanentImageStorageEnabled,
  safeImageHeaders,
} from '../middleware/upload';

export function createUploadRouter(directory = path.join(__dirname, '../../uploads/images')): Router {
  const router = Router();

  router.post(
    '/api/upload',
    uploadLimiter,
    authenticate,
    requireRole('admin', 'staff'),
    handleImageUpload,
    async (req: Request, res: Response, next: NextFunction) => {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'An image file is required.' });
        return;
      }

      const filename = generateImageFilename(file.mimetype);
      if (isPermanentImageStorageEnabled()) {
        try {
          const url = await storeImage(file.buffer, file.mimetype, filename);
          res.json({ url });
        } catch {
          res.status(503).json({ error: 'Image storage is unavailable. Please try again later.' });
        }
        return;
      }

      // Local files are for development only. Production never falls back to ephemeral disk.
      try {
        await mkdir(directory, { recursive: true });
        await writeFile(path.join(directory, filename), file.buffer, { flag: 'wx' });
        res.json({ url: '/uploads/images/' + filename });
      } catch (error) {
        next(error);
      }
    }
  );

  router.use(
    '/uploads/images',
    safeImageHeaders,
    express.static(directory, { index: false, redirect: false, dotfiles: 'deny' })
  );

  return router;
}
