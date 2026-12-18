import mongoose from 'mongoose';

// Farmer subscription for market price & demand opportunity notifications
const PriceAlertSchema = new mongoose.Schema(
  {
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    cropName: {
      type: String,
      required: [true, 'Crop name is required'],
      trim: true
    },
    preferredMarket: {
      type: String,
      trim: true,
      default: ''
    },
    notifyOnPriceRise: {
      type: Boolean,
      default: true
    },
    notifyOnPriceDrop: {
      type: Boolean,
      default: true
    },
    notifyOnHighDemand: {
      type: Boolean,
      default: true
    },
    notifyOnBetterMarket: {
      type: Boolean,
      default: true
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

PriceAlertSchema.index({ farmer: 1, cropName: 1 }, { unique: true });

export default mongoose.model('PriceAlert', PriceAlertSchema);
