import Notification from '../models/Notification.js';
import User from '../models/User.js';

// Create a single in-app notification without crashing the parent request if it fails
export const createNotification = async ({ recipient, title, message, type = 'system', relatedLink = '' }) => {
  try {
    if (!recipient) return null;
    return await Notification.create({
      recipient,
      title,
      message,
      type,
      relatedLink
    });
  } catch (error) {
    console.error('Notification creation error:', error.message);
    return null;
  }
};

// Notify all active administrators about platform events (e.g., new complaints)
export const notifyAdmins = async ({ title, message, type = 'system', relatedLink = '' }) => {
  try {
    const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
    if (!admins.length) return [];
    const docs = admins.map((admin) => ({
      recipient: admin._id,
      title,
      message,
      type,
      relatedLink
    }));
    return await Notification.insertMany(docs);
  } catch (error) {
    console.error('Admin notification error:', error.message);
    return [];
  }
};
