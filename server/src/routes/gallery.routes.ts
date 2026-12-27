import express from 'express';
import {
  createAlbum,
  getAllAlbums,
  getAlbumById,
  deleteAlbum,
  addImagesToAlbum,
  addSingleImageToAlbum,
  deleteImage,
  deleteBulkImages,
  updateAlbum,
} from '../controller/gallery.controller.js';
import { authenticate } from '../middleware/authentication.js';
import { requireRole } from '../middleware/authorization.js';

const router: express.Router = express.Router();

router.post('/create', authenticate, requireRole('ADMIN'), createAlbum);
router.get('/all/:limit/:offset', getAllAlbums);
router.get('/:id', getAlbumById);
router.patch('/update/:id', authenticate, requireRole('ADMIN'), updateAlbum);
router.delete('/delete/:id', authenticate, requireRole('ADMIN'), deleteAlbum);
router.post(
  '/:id/images',
  authenticate,
  requireRole('ADMIN'),
  addImagesToAlbum
);
router.post(
  '/:id/image',
  authenticate,
  requireRole('ADMIN'),
  addSingleImageToAlbum
);
router.delete(
  '/images/bulk',
  authenticate,
  requireRole('ADMIN'),
  deleteBulkImages
);
router.delete(
  '/image/:imageId',
  authenticate,
  requireRole('ADMIN'),
  deleteImage
);

export default router;
