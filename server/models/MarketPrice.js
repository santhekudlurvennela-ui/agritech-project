import mongoose from 'mongoose';

const PriceTrendPointSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    date: { type: Date, required: true },
    minPricePerKg: { type: Number, required: true, min: 0 },
    maxPricePerKg: { type: Number, required: true, min: 0 },
    avgPricePerKg: { type: Number, required: true, min: 0 }
  },
  { _id: false }
);

// Crop-wise Market Price and Demand record (supports state/district/market comparisons)
const MarketPriceSchema = new mongoose.Schema(
  {
    cropName: {
      type: String,
      required: [true, 'Crop name is required'],
      trim: true
    },
    category: {
      type: String,
      enum: ['Vegetables', 'Fruits', 'Grains', 'Pulses', 'Dairy', 'Seeds', 'Other'],
      required: [true, 'Category is required']
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true
    },
    district: {
      type: String,
      required: [true, 'District is required'],
      trim: true
    },
    market: {
      type: String,
      required: [true, 'Market name is required'],
      trim: true
    },
    minPricePerKg: {
      type: Number,
      required: true,
      min: 0
    },
    maxPricePerKg: {
      type: Number,
      required: true,
      min: 0
    },
    avgPricePerKg: {
      type: Number,
      required: true,
      min: 0
    },
    demandLevel: {
      type: String,
      enum: ['High', 'Medium', 'Low'],
      default: 'Medium'
    },
    isEstimatedDemand: {
      type: Boolean,
      default: true
    },
    trend: {
      type: String,
      enum: ['Rising', 'Stable', 'Falling'],
      default: 'Stable'
    },
    priceChangePercent: {
      type: Number,
      default: 0
    },
    dataSource: {
      type: String,
      trim: true,
      default: 'AgriTech Reference Market Feed (Demo Data)'
    },
    dailyTrends: {
      type: [PriceTrendPointSchema],
      default: []
    },
    historicalTrends: {
      type: [PriceTrendPointSchema],
      default: []
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

MarketPriceSchema.index({ cropName: 1, state: 1, district: 1, market: 1 });

export default mongoose.model('MarketPrice', MarketPriceSchema);
