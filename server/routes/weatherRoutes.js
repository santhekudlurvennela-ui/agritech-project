import express from 'express';
import { getWeatherAdvisory } from '../controllers/weatherController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getWeatherAdvisory);

export default router;
