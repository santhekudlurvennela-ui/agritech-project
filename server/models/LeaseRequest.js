import mongoose from 'mongoose';

// Land lease request submitted by a farmer to a landowner
const LeaseRequestSchema = new mongoose.Schema(
  {
    land: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Land',
      required: [true, 'Land reference is required']
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Farmer reference is required']
    },
    landowner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Landowner reference is required']
    },
    durationMonths: {
      type: Number,
      required: [true, 'Lease duration in months is required'],
      min: [1, 'Duration must be at least 1 month']
    },
    offeredPricePerMonth: {
      type: Number,
      required: [true, 'Offered monthly price is required'],
      min: [0, 'Offered price cannot be negative']
    },
    intendedCrop: {
      type: String,
      required: [true, 'Intended crop is required'],
      trim: true
    },
    startDate: {
      type: Date,
      required: [true, 'Preferred start date is required']
    },
    message: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Cancelled'],
      default: 'Pending'
    },
    paymentStatus: {
      type: String,
      enum: ['Unpaid', 'Paid'],
      default: 'Unpaid'
    },
    transactionId: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('LeaseRequest', LeaseRequestSchema);
