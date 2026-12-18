import express from 'express';
import {
  getMarketPrices,
  compareCropMarkets,
  evaluateSellingPrice,
  getMyPriceAlerts,
  upsertPriceAlert,
  deletePriceAlert
} from '../controllers/marketController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getMarketPrices);
router.get('/compare', compareCropMarkets);
router.post('/evaluate-price', authorize('farmer', 'admin'), evaluateSellingPrice);
router.get('/alerts', authorize('farmer'), getMyPriceAlerts);
router.post('/alerts', authorize('farmer'), upsertPriceAlert);
router.delete('/alerts/:id', authorize('farmer'), deletePriceAlert);

export default router;
