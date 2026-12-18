import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { getPaginationParams, buildPaginatedResponse } from '../utils/pagination.js';

const parseBool = (val, fallback) => {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val === 'boolean') return val;
  return val === 'true' || val === '1';
};

// Compute per-product sales & stock metrics from actual Order records
export const attachProductSalesStats = async (products) => {
  if (!products.length) return [];

  const productIds = products.map((p) => p._id);

  // Exclude Rejected and Cancelled orders from sold quantities and order revenue
  const statsRows = await Order.aggregate([
    {
      $match: {
        product: { $in: productIds },
        status: { $nin: ['Rejected', 'Cancelled'] }
      }
    },
    {
      $group: {
        _id: '$product',
        soldQuantity: { $sum: '$quantity' },
        ordersCount: { $sum: 1 },
        completedRevenue: {
          $sum: {
            $cond: [
              {
                $or: [
                  { $eq: ['$status', 'Delivered'] },
                  { $eq: ['$paymentStatus', 'Paid'] }
                ]
              },
              '$totalPrice',
              0
            ]
          }
        },
        grossOrderValue: { $sum: '$totalPrice' }
      }
    }
  ]);

  const statsMap = new Map(statsRows.map((row) => [row._id.toString(), row]));

  return products.map((prodDoc) => {
    const prod = prodDoc.toObject ? prodDoc.toObject() : { ...prodDoc };
    const st = statsMap.get(prod._id.toString());
    const soldQuantity = st?.soldQuantity || 0;
    const remainingStock = prod.quantity || 0;
    const computedInitial = remainingStock + soldQuantity;
    const totalStock =
      typeof prod.initialStock === 'number' && prod.initialStock >= computedInitial
        ? prod.initialStock
        : computedInitial;

    return {
      ...prod,
      salesStats: {
        totalStock,
        soldQuantity,
        remainingStock,
        totalRevenue: Number((st?.completedRevenue || 0).toFixed(2)),
        grossOrderValue: Number((st?.grossOrderValue || 0).toFixed(2)),
        currentPrice: prod.price,
        ordersCount: st?.ordersCount || 0
      }
    };
  });
};

// @desc    Browse marketplace products with search, category, deal, and surplus filters
// @route   GET /api/products
// @access  Private
export const getProducts = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search, category, dealType, isSurplus, availableOnly, farmerId } = req.query;

    const filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } }
      ];
    }
    if (category) filter.category = category;
    if (dealType === 'any_deal') {
      filter.dealType = { $in: ['daily', 'weekly'] };
    } else if (dealType && ['none', 'daily', 'weekly'].includes(dealType)) {
      filter.dealType = dealType;
    }
    if (isSurplus === 'true') filter.isSurplus = true;
    if (availableOnly === 'true') filter.isAvailable = true;
    if (farmerId) filter.farmer = farmerId;

    const [items, total] = await Promise.all([
      Product.find(filter)
        .populate('farmer', 'name email phone farmName farmLocation specialization')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Product.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Products retrieved successfully',
      data: buildPaginatedResponse(items, total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged-in farmer's own products with database-calculated sales summary
// @route   GET /api/products/my
// @access  Private (farmer)
export const getMyProducts = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search, category, dealType, isSurplus, availability } = req.query;

    const filter = { farmer: req.user._id };
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } }
      ];
    }
    if (category) filter.category = category;
    if (dealType && ['none', 'daily', 'weekly'].includes(dealType)) filter.dealType = dealType;
    if (isSurplus === 'true') filter.isSurplus = true;
    if (availability === 'available') {
      filter.isAvailable = true;
      filter.quantity = { $gt: 0 };
    } else if (availability === 'out_of_stock') {
      filter.$or = [{ isAvailable: false }, { quantity: { $lte: 0 } }];
    }

    const [pagedItems, total, allFarmerProducts] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Product.countDocuments(filter),
      Product.find({ farmer: req.user._id }).sort({ createdAt: -1 })
    ]);

    const enrichedItems = await attachProductSalesStats(pagedItems);
    const allEnriched = await attachProductSalesStats(allFarmerProducts);

    // Aggregate overall sales summary across all farmer products
    const summary = allEnriched.reduce(
      (acc, item) => {
        acc.totalProducts += 1;
        acc.totalStock += item.salesStats.totalStock;
        acc.totalSold += item.salesStats.soldQuantity;
        acc.totalRemaining += item.salesStats.remainingStock;
        acc.totalRevenue += item.salesStats.totalRevenue;
        acc.totalOrders += item.salesStats.ordersCount;
        return acc;
      },
      {
        totalProducts: 0,
        totalStock: 0,
        totalSold: 0,
        totalRemaining: 0,
        totalRevenue: 0,
        totalOrders: 0
      }
    );
    summary.totalRevenue = Number(summary.totalRevenue.toFixed(2));

    res.json({
      success: true,
      message: 'Your products retrieved successfully',
      data: {
        ...buildPaginatedResponse(enrichedItems, total, page, limit),
        summary,
        allProductSales: allEnriched.map((p) => ({
          _id: p._id,
          name: p.name,
          category: p.category,
          unit: p.unit,
          isAvailable: p.isAvailable && p.quantity > 0,
          ...p.salesStats
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single product details
// @route   GET /api/products/:id
// @access  Private
export const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate(
      'farmer',
      'name email phone address farmName farmLocation farmBio specialization'
    );

    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    res.json({
      success: true,
      message: 'Product retrieved successfully',
      data: product
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new agricultural product
// @route   POST /api/products
// @access  Private (farmer)
export const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      description,
      category,
      price,
      unit,
      quantity,
      harvestDate,
      isAvailable,
      dealType = 'none',
      discountPercent = 0,
      isSurplus,
      surplusNote = '',
      image = '',
      location
    } = req.body;

    const imagePath = req.file ? `/uploads/${req.file.filename}` : image;
    const numericQty = Number(quantity);

    const product = await Product.create({
      farmer: req.user._id,
      name,
      description,
      category,
      price: Number(price),
      unit: unit || 'kg',
      quantity: numericQty,
      initialStock: numericQty,
      harvestDate: harvestDate ? new Date(harvestDate) : null,
      isAvailable: numericQty > 0 ? parseBool(isAvailable, true) : false,
      dealType,
      discountPercent: dealType === 'none' ? 0 : Number(discountPercent || 0),
      isSurplus: parseBool(isSurplus, false),
      surplusNote,
      image: imagePath,
      location: location || req.user.farmLocation || req.user.address || ''
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an agricultural product (owner farmer or admin)
// @route   PUT /api/products/:id
// @access  Private (farmer, admin)
export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    if (product.farmer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Not authorized to update this product');
    }

    const stringFields = ['name', 'description', 'category', 'unit', 'dealType', 'surplusNote', 'location'];
    stringFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    });

    if (req.body.price !== undefined) product.price = Number(req.body.price);
    if (req.body.harvestDate !== undefined) {
      product.harvestDate = req.body.harvestDate ? new Date(req.body.harvestDate) : null;
    }

    if (req.body.quantity !== undefined) {
      const newRemaining = Math.max(0, Number(req.body.quantity));
      const [soldRow] = await Order.aggregate([
        {
          $match: {
            product: product._id,
            status: { $nin: ['Rejected', 'Cancelled'] }
          }
        },
        { $group: { _id: null, soldQuantity: { $sum: '$quantity' } } }
      ]);
      const soldQty = soldRow?.soldQuantity || 0;
      product.quantity = newRemaining;
      // Keep Total Stock = Remaining + Sold synchronized when restocking/editing
      product.initialStock = newRemaining + soldQty;
    }

    if (req.body.discountPercent !== undefined) product.discountPercent = Number(req.body.discountPercent);
    if (req.body.isAvailable !== undefined) {
      const requestedAvail = parseBool(req.body.isAvailable, product.isAvailable);
      product.isAvailable = product.quantity > 0 ? requestedAvail : false;
    }
    if (req.body.isSurplus !== undefined) product.isSurplus = parseBool(req.body.isSurplus, product.isSurplus);

    if (product.dealType === 'none') {
      product.discountPercent = 0;
    }

    if (req.file) {
      product.image = `/uploads/${req.file.filename}`;
    } else if (req.body.image !== undefined) {
      product.image = req.body.image;
    }

    const updated = await product.save();

    res.json({
      success: true,
      message: 'Product updated successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete an agricultural product (owner farmer or admin)
// @route   DELETE /api/products/:id
// @access  Private (farmer, admin)
export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    if (product.farmer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Not authorized to delete this product');
    }

    await product.deleteOne();

    res.json({
      success: true,
      message: 'Product deleted successfully',
      data: { _id: product._id }
    });
  } catch (error) {
    next(error);
  }
};
