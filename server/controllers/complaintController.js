import Complaint from '../models/Complaint.js';
import { getPaginationParams, buildPaginatedResponse } from '../utils/pagination.js';
import { createNotification, notifyAdmins } from '../utils/notificationHelper.js';

// @desc    Get complaints (Admin sees all; regular users see only their own)
// @route   GET /api/complaints
// @access  Private
export const getComplaints = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { status, category, search } = req.query;

    const filter = req.user.role === 'admin' ? {} : { submittedBy: req.user._id };
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (search) {
      filter.$or = [
        { subject: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const [items, total] = await Promise.all([
      Complaint.find(filter)
        .populate('submittedBy', 'name email role')
        .populate('resolvedBy', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Complaint.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Complaints retrieved successfully',
      data: buildPaginatedResponse(items, total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit a complaint or platform feedback
// @route   POST /api/complaints
// @access  Private
export const createComplaint = async (req, res, next) => {
  try {
    const { subject, category = 'Other', description } = req.body;
    if (!subject || !description) {
      res.status(400);
      throw new Error('Subject and description are required');
    }

    const complaint = await Complaint.create({
      submittedBy: req.user._id,
      subject,
      category,
      description
    });

    await notifyAdmins({
      title: 'New Complaint / Feedback',
      message: `${req.user.name} (${req.user.role}) submitted: "${subject}".`,
      type: 'complaint',
      relatedLink: '/complaints'
    });

    const populated = await Complaint.findById(complaint._id).populate('submittedBy', 'name email role');

    res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Review and respond to a complaint (Admin only)
// @route   PUT /api/complaints/:id
// @access  Private (admin)
export const updateComplaint = async (req, res, next) => {
  try {
    const { status, adminResponse } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      res.status(404);
      throw new Error('Complaint not found');
    }

    if (status && ['Open', 'In Review', 'Resolved'].includes(status)) {
      complaint.status = status;
    }
    if (adminResponse !== undefined) {
      complaint.adminResponse = adminResponse;
    }
    complaint.resolvedBy = req.user._id;
    await complaint.save();

    await createNotification({
      recipient: complaint.submittedBy,
      title: `Complaint Update: ${complaint.status}`,
      message: `Admin updated your ticket "${complaint.subject}".`,
      type: 'complaint',
      relatedLink: '/complaints'
    });

    const populated = await Complaint.findById(complaint._id)
      .populate('submittedBy', 'name email role')
      .populate('resolvedBy', 'name email');

    res.json({
      success: true,
      message: 'Complaint updated successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a complaint (Owner while Open, or Admin)
// @route   DELETE /api/complaints/:id
// @access  Private
export const deleteComplaint = async (req, res, next) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      res.status(404);
      throw new Error('Complaint not found');
    }

    const isOwner = complaint.submittedBy.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Not authorized to delete this complaint');
    }

    await complaint.deleteOne();

    res.json({
      success: true,
      message: 'Complaint deleted successfully',
      data: { _id: complaint._id }
    });
  } catch (error) {
    next(error);
  }
};
