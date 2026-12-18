import express from 'express';
import {
  getProducts,
  getMyProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
} from '../controllers/productController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getProducts);
router.get('/my', authorize('farmer'), getMyProducts);
router.get('/:id', getProductById);
router.post('/', authorize('farmer'), upload.single('image'), createProduct);
router.put('/:id', authorize('farmer', 'admin'), upload.single('image'), updateProduct);
router.delete('/:id', authorize('farmer', 'admin'), deleteProduct);

export default router;
