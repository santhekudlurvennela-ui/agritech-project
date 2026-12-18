import express from 'express';
import { getFarmerDashboardOverview } from '../controllers/farmerController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/dashboard', protect, authorize('farmer'), getFarmerDashboardOverview);

export default router;
