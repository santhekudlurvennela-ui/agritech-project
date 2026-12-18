import mongoose from 'mongoose';

// User complaints and platform feedback reviewed by administrators
const ComplaintSchema = new mongoose.Schema(
  {
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true
    },
    category: {
      type: String,
      enum: ['Product Quality', 'Order Issue', 'Land Listing', 'Payment', 'Platform Feedback', 'Other'],
      default: 'Other'
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true
    },
    status: {
      type: String,
      enum: ['Open', 'In Review', 'Resolved'],
      default: 'Open'
    },
    adminResponse: {
      type: String,
      trim: true,
      default: ''
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('Complaint', ComplaintSchema);
