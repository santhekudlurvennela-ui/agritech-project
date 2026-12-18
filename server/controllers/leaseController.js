import LeaseRequest from '../models/LeaseRequest.js';
import Land from '../models/Land.js';
import { getPaginationParams, buildPaginatedResponse } from '../utils/pagination.js';
import { createNotification } from '../utils/notificationHelper.js';

// @desc    Get lease requests scoped by role (customer own, farmer incoming+sent, landowner incoming, admin all)
// @route   GET /api/leases
// @access  Private (user, farmer, landowner, admin)
export const getLeaseRequests = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { status, scope } = req.query;

    const filter = {};
    if (req.user.role === 'user') {
      filter.farmer = req.user._id;
    } else if (req.user.role === 'landowner') {
      filter.landowner = req.user._id;
    } else if (req.user.role === 'farmer') {
      if (scope === 'incoming') {
        filter.landowner = req.user._id;
      } else if (scope === 'sent') {
        filter.farmer = req.user._id;
      } else {
        filter.$or = [{ landowner: req.user._id }, { farmer: req.user._id }];
      }
    }

    if (status) filter.status = status;

    const [items, total] = await Promise.all([
      LeaseRequest.find(filter)
        .populate('land', 'title location areaInAcres leasePricePerMonth soilType image isAvailable')
        .populate('farmer', 'name email phone role farmName farmLocation')
        .populate('landowner', 'name email phone role farmName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      LeaseRequest.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Lease requests retrieved successfully',
      data: buildPaginatedResponse(items, total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit a land lease request (Customer or Farmer on someone else's land)
// @route   POST /api/leases
// @access  Private (user, farmer)
export const createLeaseRequest = async (req, res, next) => {
  try {
    const { landId, durationMonths, offeredPricePerMonth, intendedCrop, startDate, message = '' } = req.body;

    if (!landId || !durationMonths || offeredPricePerMonth === undefined || !intendedCrop || !startDate) {
      res.status(400);
      throw new Error('Land, duration, offered price, intended crop, and start date are required');
    }

    const land = await Land.findById(landId);
    if (!land) {
      res.status(404);
      throw new Error('Land listing not found');
    }

    if (land.landowner.toString() === req.user._id.toString()) {
      res.status(400);
      throw new Error('You cannot submit a lease request for your own land listing');
    }

    if (!land.isAvailable) {
      res.status(400);
      throw new Error('This land is currently unavailable for lease');
    }

    const existingPending = await LeaseRequest.findOne({
      land: land._id,
      farmer: req.user._id,
      status: 'Pending'
    });
    if (existingPending) {
      res.status(400);
      throw new Error('You already have a pending lease request for this land');
    }

    const leaseRequest = await LeaseRequest.create({
      land: land._id,
      farmer: req.user._id,
      landowner: land.landowner,
      durationMonths: Number(durationMonths),
      offeredPricePerMonth: Number(offeredPricePerMonth),
      intendedCrop,
      startDate,
      message
    });

    await createNotification({
      recipient: land.landowner,
      title: 'New Land Lease Request',
      message: `${req.user.name} requested to lease "${land.title}" for ${durationMonths} months.`,
      type: 'lease',
      relatedLink: '/leases'
    });

    const populated = await LeaseRequest.findById(leaseRequest._id)
      .populate('land', 'title location areaInAcres leasePricePerMonth soilType image')
      .populate('farmer', 'name email phone role farmName farmLocation')
      .populate('landowner', 'name email phone role farmName');

    res.status(201).json({
      success: true,
      message: 'Lease request submitted successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve, reject, or cancel a lease request
// @route   PUT /api/leases/:id/status
// @access  Private (user, farmer, landowner, admin)
export const updateLeaseStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const lease = await LeaseRequest.findById(req.params.id).populate('land', 'title');
    if (!lease) {
      res.status(404);
      throw new Error('Lease request not found');
    }

    const isApplicant = lease.farmer.toString() === req.user._id.toString();
    const isListingOwner = lease.landowner.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isApplicant && !isListingOwner && !isAdmin) {
      res.status(403);
      throw new Error('Not authorized to update this lease request');
    }

    if (isApplicant && !isListingOwner && !isAdmin) {
      if (status !== 'Cancelled' || lease.status !== 'Pending') {
        res.status(400);
        throw new Error('Applicants can only cancel pending lease requests');
      }
    } else if (!['Approved', 'Rejected'].includes(status)) {
      res.status(400);
      throw new Error('Status must be Approved or Rejected');
    }

    lease.status = status;
    await lease.save();

    // Mark land unavailable once a lease request is approved
    if (status === 'Approved' && lease.land) {
      await Land.findByIdAndUpdate(lease.land._id, { isAvailable: false });
    }

    const recipientId = isApplicant ? lease.landowner : lease.farmer;
    await createNotification({
      recipient: recipientId,
      title: `Lease Request ${status}`,
      message: `Lease request for "${lease.land?.title || 'land'}" has been ${status.toLowerCase()}.`,
      type: 'lease',
      relatedLink: '/leases'
    });

    res.json({
      success: true,
      message: `Lease request ${status.toLowerCase()}`,
      data: lease
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mock lease deposit payment for an approved lease request
// @route   PUT /api/leases/:id/pay
// @access  Private (user, farmer)
export const payLeaseDeposit = async (req, res, next) => {
  try {
    const lease = await LeaseRequest.findById(req.params.id).populate('land', 'title');
    if (!lease) {
      res.status(404);
      throw new Error('Lease request not found');
    }

    if (lease.farmer.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Only the requesting applicant can pay this lease deposit');
    }

    if (lease.status !== 'Approved') {
      res.status(400);
      throw new Error('Lease deposit can only be paid after approval');
    }

    if (lease.paymentStatus === 'Paid') {
      res.status(400);
      throw new Error('Lease deposit is already paid');
    }

    lease.paymentStatus = 'Paid';
    lease.transactionId = `TXN-LEASE-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    await lease.save();

    await createNotification({
      recipient: lease.landowner,
      title: 'Lease Deposit Paid',
      message: `Deposit paid (${lease.transactionId}) for "${lease.land?.title || 'land'}".`,
      type: 'lease',
      relatedLink: '/leases'
    });

    res.json({
      success: true,
      message: 'Lease deposit payment successful',
      data: lease
    });
  } catch (error) {
    next(error);
  }
};
