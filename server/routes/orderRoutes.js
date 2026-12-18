import express from 'express';
import {
  getOrders,
  createOrder,
  updateOrderStatus,
  payOrder,
  deleteOrder
} from '../controllers/orderController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', authorize('user', 'farmer', 'admin'), getOrders);
router.post('/', authorize('user', 'farmer'), createOrder);
router.put('/:id/status', authorize('user', 'farmer', 'admin'), updateOrderStatus);
router.put('/:id/pay', authorize('user', 'farmer'), payOrder);
router.delete('/:id', authorize('admin'), deleteOrder);

export default router;
