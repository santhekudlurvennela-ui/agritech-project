import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Land from '../models/Land.js';
import LeaseRequest from '../models/LeaseRequest.js';
import Complaint from '../models/Complaint.js';
import { getPaginationParams, buildPaginatedResponse } from '../utils/pagination.js';

// @desc    Get platform-wide analytics for Admin dashboard
// @route   GET /api/admin/stats
// @access  Private (admin)
export const getAdminStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      farmersCount,
      customersCount,
      landownersCount,
      totalProducts,
      activeDealsCount,
      surplusCount,
      totalLands,
      availableLandsCount,
      totalOrders,
      pendingOrdersCount,
      totalLeases,
      openComplaintsCount,
      revenueResult
    ] = await Promise.all([
      User.countDocuments({ role: { $ne: 'admin' } }),
      User.countDocuments({ role: 'farmer' }),
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'landowner' }),
      Product.countDocuments(),
      Product.countDocuments({ dealType: { $in: ['daily', 'weekly'] } }),
      Product.countDocuments({ isSurplus: true }),
      Land.countDocuments(),
      Land.countDocuments({ isAvailable: true }),
      Order.countDocuments(),
      Order.countDocuments({ status: 'Pending' }),
      LeaseRequest.countDocuments(),
      Complaint.countDocuments({ status: { $ne: 'Resolved' } }),
      Order.aggregate([
        { $match: { status: { $nin: ['Rejected', 'Cancelled'] } } },
        { $group: { _id: null, totalRevenue: { $sum: '$totalPrice' } } }
      ])
    ]);

    const totalRevenue = revenueResult[0]?.totalRevenue || 0;

    res.json({
      success: true,
      message: 'Admin statistics retrieved successfully',
      data: {
        users: {
          total: totalUsers,
          farmers: farmersCount,
          customers: customersCount,
          landowners: landownersCount
        },
        products: {
          total: totalProducts,
          deals: activeDealsCount,
          surplus: surplusCount
        },
        lands: {
          total: totalLands,
          available: availableLandsCount
        },
        orders: {
          total: totalOrders,
          pending: pendingOrdersCount,
          revenue: Number(totalRevenue.toFixed(2))
        },
        leases: {
          total: totalLeases
        },
        complaints: {
          open: openComplaintsCount
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List registered users with search, role filter, and pagination
// @route   GET /api/admin/users
// @access  Private (admin)
export const getAllUsers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search, role } = req.query;

    const filter = {};
    if (role && ['user', 'farmer', 'landowner', 'admin'].includes(role)) {
      filter.role = role;
    }
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { farmName: { $regex: search, $options: 'i' } }
      ];
    }

    const [items, total] = await Promise.all([
      User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Users retrieved successfully',
      data: buildPaginatedResponse(items, total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle user active/inactive status (prevents deactivating admins)
// @route   PUT /api/admin/users/:id/toggle
// @access  Private (admin)
export const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    if (user.role === 'admin') {
      res.status(400);
      throw new Error('Cannot deactivate an administrator account');
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a non-admin user account
// @route   DELETE /api/admin/users/:id
// @access  Private (admin)
export const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    if (user.role === 'admin') {
      res.status(400);
      throw new Error('Administrator accounts cannot be deleted');
    }

    await user.deleteOne();

    res.json({
      success: true,
      message: 'User deleted successfully',
      data: { _id: user._id }
    });
  } catch (error) {
    next(error);
  }
};
