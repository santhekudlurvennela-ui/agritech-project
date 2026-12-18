import mongoose from 'mongoose';

const StatusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      required: true
    },
    updatedAt: {
      type: Date,
      default: Date.now
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    note: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { _id: false }
);

// Marketplace product order placed by a customer for a farmer's produce
const OrderSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Customer reference is required']
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Farmer reference is required']
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product reference is required']
    },
    quantity: {
      type: Number,
      required: [true, 'Order quantity is required'],
      min: [1, 'Quantity must be at least 1']
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0
    },
    shippingAddress: {
      type: String,
      required: [true, 'Shipping address is required'],
      trim: true
    },
    contactPhone: {
      type: String,
      required: [true, 'Contact phone is required'],
      trim: true
    },
    notes: {
      type: String,
      trim: true,
      default: ''
    },
    // Supports full 7-step shipping workflow plus legacy Pending/Accepted and Rejected/Cancelled
    status: {
      type: String,
      enum: [
        'Pending',
        'Order Placed',
        'Accepted',
        'Order Accepted',
        'Processing',
        'Packed',
        'Shipped',
        'Out for Delivery',
        'Delivered',
        'Rejected',
        'Cancelled'
      ],
      default: 'Order Placed'
    },
    statusUpdatedAt: {
      type: Date,
      default: Date.now
    },
    statusHistory: {
      type: [StatusHistorySchema],
      default: []
    },
    paymentStatus: {
      type: String,
      enum: ['Unpaid', 'Paid'],
      default: 'Unpaid'
    },
    transactionId: {
      type: String,
      default: ''
    },
    paidAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('Order', OrderSchema);
