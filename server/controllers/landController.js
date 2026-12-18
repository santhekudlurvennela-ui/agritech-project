import Land from '../models/Land.js';
import { getPaginationParams, buildPaginatedResponse } from '../utils/pagination.js';

const parseBool = (val, fallback) => {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val === 'boolean') return val;
  return val === 'true' || val === '1';
};

// @desc    Browse agricultural land listings with search and filters
// @route   GET /api/lands
// @access  Private
export const getLands = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search, soilType, availableOnly } = req.query;

    const filter = {};
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    if (soilType) filter.soilType = soilType;
    if (availableOnly === 'true') filter.isAvailable = true;

    const [items, total] = await Promise.all([
      Land.find(filter)
        .populate('landowner', 'name email phone address role farmName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Land.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Land listings retrieved successfully',
      data: buildPaginatedResponse(items, total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged-in farmer or landowner's own land listings
// @route   GET /api/lands/my
// @access  Private (farmer, landowner)
export const getMyLands = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search } = req.query;

    const filter = { landowner: req.user._id };
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } }
      ];
    }

    const [items, total] = await Promise.all([
      Land.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Land.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Your land listings retrieved successfully',
      data: buildPaginatedResponse(items, total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single land listing details
// @route   GET /api/lands/:id
// @access  Private
export const getLandById = async (req, res, next) => {
  try {
    const land = await Land.findById(req.params.id).populate(
      'landowner',
      'name email phone address role farmName'
    );
    if (!land) {
      res.status(404);
      throw new Error('Land listing not found');
    }

    res.json({
      success: true,
      message: 'Land listing retrieved successfully',
      data: land
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new agricultural land listing
// @route   POST /api/lands
// @access  Private (farmer, landowner)
export const createLand = async (req, res, next) => {
  try {
    const {
      title,
      description,
      location,
      areaInAcres,
      leasePricePerMonth,
      soilType = 'Loamy',
      waterSource = 'Borewell',
      isAvailable,
      image = ''
    } = req.body;

    const imagePath = req.file ? `/uploads/${req.file.filename}` : image;

    const land = await Land.create({
      landowner: req.user._id,
      title,
      description,
      location,
      areaInAcres: Number(areaInAcres),
      leasePricePerMonth: Number(leasePricePerMonth),
      soilType,
      waterSource,
      isAvailable: parseBool(isAvailable, true),
      image: imagePath
    });

    res.status(201).json({
      success: true,
      message: 'Land listing created successfully',
      data: land
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a land listing (owner farmer/landowner or admin)
// @route   PUT /api/lands/:id
// @access  Private (farmer, landowner, admin)
export const updateLand = async (req, res, next) => {
  try {
    const land = await Land.findById(req.params.id);
    if (!land) {
      res.status(404);
      throw new Error('Land listing not found');
    }

    if (land.landowner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Not authorized to update this land listing');
    }

    const stringFields = ['title', 'description', 'location', 'soilType', 'waterSource'];
    stringFields.forEach((field) => {
      if (req.body[field] !== undefined) land[field] = req.body[field];
    });

    if (req.body.areaInAcres !== undefined) land.areaInAcres = Number(req.body.areaInAcres);
    if (req.body.leasePricePerMonth !== undefined) land.leasePricePerMonth = Number(req.body.leasePricePerMonth);
    if (req.body.isAvailable !== undefined) land.isAvailable = parseBool(req.body.isAvailable, land.isAvailable);

    if (req.file) {
      land.image = `/uploads/${req.file.filename}`;
    } else if (req.body.image !== undefined) {
      land.image = req.body.image;
    }

    const updated = await land.save();

    res.json({
      success: true,
      message: 'Land listing updated successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a land listing (owner farmer/landowner or admin)
// @route   DELETE /api/lands/:id
// @access  Private (farmer, landowner, admin)
export const deleteLand = async (req, res, next) => {
  try {
    const land = await Land.findById(req.params.id);
    if (!land) {
      res.status(404);
      throw new Error('Land listing not found');
    }

    if (land.landowner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Not authorized to delete this land listing');
    }

    await land.deleteOne();

    res.json({
      success: true,
      message: 'Land listing deleted successfully',
      data: { _id: land._id }
    });
  } catch (error) {
    next(error);
  }
};
