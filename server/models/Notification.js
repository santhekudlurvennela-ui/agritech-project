import mongoose from 'mongoose';

// In-app notification for order, lease, complaint, and system updates
const NotificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true
    },
    type: {
      type: String,
      enum: ['order', 'lease', 'complaint', 'deal', 'system'],
      default: 'system'
    },
    isRead: {
      type: Boolean,
      default: false
    },
    relatedLink: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('Notification', NotificationSchema);
