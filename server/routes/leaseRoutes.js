import express from 'express';
import {
  getLeaseRequests,
  createLeaseRequest,
  updateLeaseStatus,
  payLeaseDeposit
} from '../controllers/leaseController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', authorize('user', 'farmer', 'landowner', 'admin'), getLeaseRequests);
router.post('/', authorize('user', 'farmer'), createLeaseRequest);
router.put('/:id/status', authorize('user', 'farmer', 'landowner', 'admin'), updateLeaseStatus);
router.put('/:id/pay', authorize('user', 'farmer'), payLeaseDeposit);

export default router;
