import mongoose from 'mongoose';

// Agricultural product listed by a farmer on the marketplace
const ProductSchema = new mongoose.Schema(
  {
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Farmer reference is required']
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true
    },
    category: {
      type: String,
      enum: [
        'Vegetables',
        'Fruits',
        'Grains',
        'Pulses',
        'Dairy',
        'Seeds',
        'Fertilizers',
        'Equipment',
        'Other'
      ],
      required: [true, 'Category is required']
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative']
    },
    unit: {
      type: String,
      trim: true,
      default: 'kg'
    },
    // Current remaining quantity available for purchase
    quantity: {
      type: Number,
      required: [true, 'Available quantity is required'],
      min: [0, 'Quantity cannot be negative']
    },
    // Initial/total stock added by the farmer (used for Total Stock = Remaining + Sold)
    initialStock: {
      type: Number,
      min: [0, 'Initial stock cannot be negative'],
      default: 0
    },
    harvestDate: {
      type: Date,
      default: null
    },
    isAvailable: {
      type: Boolean,
      default: true
    },
    // Daily / weekly promotional deal settings
    dealType: {
      type: String,
      enum: ['none', 'daily', 'weekly'],
      default: 'none'
    },
    discountPercent: {
      type: Number,
      min: [0, 'Discount cannot be negative'],
      max: [90, 'Discount cannot exceed 90%'],
      default: 0
    },
    // Surplus produce flag to help reduce agricultural waste
    isSurplus: {
      type: Boolean,
      default: false
    },
    surplusNote: {
      type: String,
      trim: true,
      default: ''
    },
    image: {
      type: String,
      default: ''
    },
    location: {
      type: String,
      trim: true,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('Product', ProductSchema);
