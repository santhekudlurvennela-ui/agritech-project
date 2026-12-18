import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';

// Build safe user payload without password
const formatUserResponse = (user, includeToken = false) => {
  const payload = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    address: user.address,
    farmName: user.farmName,
    farmLocation: user.farmLocation,
    farmBio: user.farmBio,
    specialization: user.specialization,
    isActive: user.isActive,
    createdAt: user.createdAt
  };

  if (includeToken) {
    payload.token = generateToken(user._id, user.role);
  }

  return payload;
};

// @desc    Register a new customer, farmer, or landowner
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res, next) => {
  const {
    name,
    email,
    password,
    role = 'user',
    phone = '',
    address = '',
    farmName = '',
    farmLocation = '',
    farmBio = '',
    specialization = ''
  } = req.body;

  try {
    // Prevent self-registration as admin
    if (role === 'admin') {
      res.status(403);
      throw new Error('Admin registration is not allowed');
    }

    const allowedPublicRoles = ['user', 'farmer', 'landowner'];
    if (!allowedPublicRoles.includes(role)) {
      res.status(400);
      throw new Error('Invalid role selected. Choose user, farmer, or landowner.');
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      res.status(400);
      throw new Error('User already exists');
    }

    const user = await User.create({
      name,
      email,
      password,
      role,
      phone,
      address,
      farmName,
      farmLocation,
      farmBio,
      specialization
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: formatUserResponse(user, true)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user and return JWT
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    if (!email || !password) {
      res.status(400);
      throw new Error('Please provide email and password');
    }

    const user = await User.findOne({ email });

    if (!user || !(await user.comparePassword(password))) {
      res.status(401);
      throw new Error('Invalid email or password');
    }

    if (!user.isActive) {
      res.status(403);
      throw new Error('Your account has been deactivated. Contact administrator.');
    }

    res.json({
      success: true,
      message: 'Login successful',
      data: formatUserResponse(user, true)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current logged-in user profile
// @route   GET /api/auth/me
// @access  Private
export const getUserProfile = async (req, res, next) => {
  try {
    res.json({
      success: true,
      message: 'Profile retrieved successfully',
      data: req.user
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update own personal & farmer profile details
// @route   PUT /api/auth/profile
// @access  Private
export const updateUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    const editableFields = [
      'name',
      'phone',
      'address',
      'farmName',
      'farmLocation',
      'farmBio',
      'specialization'
    ];

    editableFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        user[field] = req.body[field];
      }
    });

    const updatedUser = await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: formatUserResponse(updatedUser, false)
    });
  } catch (error) {
    next(error);
  }
};
