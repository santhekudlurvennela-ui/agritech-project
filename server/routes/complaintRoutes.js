import express from 'express';
import {
  getComplaints,
  createComplaint,
  updateComplaint,
  deleteComplaint
} from '../controllers/complaintController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getComplaints);
router.post('/', createComplaint);
router.put('/:id', authorize('admin'), updateComplaint);
router.delete('/:id', deleteComplaint);

export default router;
