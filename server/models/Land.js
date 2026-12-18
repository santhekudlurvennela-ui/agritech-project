import mongoose from 'mongoose';

// Agricultural land parcel listed for lease or rent by a landowner
const LandSchema = new mongoose.Schema(
  {
    landowner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Landowner reference is required']
    },
    title: {
      type: String,
      required: [true, 'Land title is required'],
      trim: true
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true
    },
    areaInAcres: {
      type: Number,
      required: [true, 'Area in acres is required'],
      min: [0.1, 'Area must be at least 0.1 acres']
    },
    leasePricePerMonth: {
      type: Number,
      required: [true, 'Monthly lease price is required'],
      min: [0, 'Lease price cannot be negative']
    },
    soilType: {
      type: String,
      enum: ['Alluvial', 'Black', 'Red', 'Laterite', 'Sandy', 'Loamy', 'Other'],
      default: 'Loamy'
    },
    waterSource: {
      type: String,
      trim: true,
      default: 'Borewell'
    },
    isAvailable: {
      type: Boolean,
      default: true
    },
    image: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('Land', LandSchema);
