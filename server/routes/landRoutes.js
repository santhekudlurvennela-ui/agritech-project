import express from 'express';
import {
  getLands,
  getMyLands,
  getLandById,
  createLand,
  updateLand,
  deleteLand
} from '../controllers/landController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getLands);
router.get('/my', authorize('farmer', 'landowner'), getMyLands);
router.get('/:id', getLandById);
router.post('/', authorize('farmer', 'landowner'), upload.single('image'), createLand);
router.put('/:id', authorize('farmer', 'landowner', 'admin'), upload.single('image'), updateLand);
router.delete('/:id', authorize('farmer', 'landowner', 'admin'), deleteLand);

export default router;
