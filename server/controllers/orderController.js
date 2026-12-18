import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { getPaginationParams, buildPaginatedResponse } from '../utils/pagination.js';
import { createNotification } from '../utils/notificationHelper.js';

const SHIPPING_STATUSES = [
  'Order Accepted',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered'
];

const INITIAL_PENDING_STATUSES = ['Pending', 'Order Placed'];
const TERMINAL_STATUSES = ['Rejected', 'Cancelled'];

// @desc    Get orders scoped by user role (customer own, farmer incoming, admin all)
// @route   GET /api/orders
// @access  Private (user, farmer, admin)
export const getOrders = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { status, search } = req.query;

    const filter = {};
    if (req.user.role === 'user') {
      filter.customer = req.user._id;
    } else if (req.user.role === 'farmer') {
      filter.farmer = req.user._id;
    }

    if (status) {
      if (status === 'Pending' || status === 'Order Placed') {
        filter.status = { $in: ['Pending', 'Order Placed'] };
      } else if (status === 'Accepted' || status === 'Order Accepted') {
        filter.status = { $in: ['Accepted', 'Order Accepted'] };
      } else {
        filter.status = status;
      }
    }

    if (search) {
      filter.$or = [
        { shippingAddress: { $regex: search, $options: 'i' } },
        { transactionId: { $regex: search, $options: 'i' } },
        { contactPhone: { $regex: search, $options: 'i' } }
      ];
    }

    const [items, total] = await Promise.all([
      Order.find(filter)
        .populate('customer', 'name email phone')
        .populate('farmer', 'name email phone farmName farmLocation')
        .populate('product', 'name price unit image category dealType discountPercent')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Orders retrieved successfully',
      data: buildPaginatedResponse(items, total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Place a new product order
// @route   POST /api/orders
// @access  Private (user, farmer)
export const createOrder = async (req, res, next) => {
  try {
    const { productId, quantity, shippingAddress, contactPhone, notes = '' } = req.body;
    const orderQty = Number(quantity);

    if (!productId || !orderQty || orderQty < 1 || !shippingAddress || !contactPhone) {
      res.status(400);
      throw new Error('Product, valid quantity, shipping address, and contact phone are required');
    }

    const product = await Product.findById(productId);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    if (product.farmer.toString() === req.user._id.toString()) {
      res.status(400);
      throw new Error('You cannot place an order for your own product');
    }

    if (!product.isAvailable || product.quantity < orderQty) {
      res.status(400);
      throw new Error(`Insufficient stock. Available: ${product.quantity} ${product.unit}`);
    }

    // Apply promotional discount if product has an active daily/weekly deal
    const hasDeal = product.dealType !== 'none' && product.discountPercent > 0;
    const effectiveUnitPrice = hasDeal
      ? Number((product.price * (1 - product.discountPercent / 100)).toFixed(2))
      : product.price;
    const totalPrice = Number((effectiveUnitPrice * orderQty).toFixed(2));

    // Preserve initialStock for accurate sales summary before decrementing remaining quantity
    if (!product.initialStock || product.initialStock < product.quantity) {
      product.initialStock = product.quantity;
    }

    // Decrement remaining stock and mark unavailable if stock reaches 0
    product.quantity -= orderQty;
    if (product.quantity <= 0) {
      product.quantity = 0;
      product.isAvailable = false;
    }
    await product.save();

    const now = new Date();
    const order = await Order.create({
      customer: req.user._id,
      farmer: product.farmer,
      product: product._id,
      quantity: orderQty,
      unitPrice: effectiveUnitPrice,
      totalPrice,
      shippingAddress,
      contactPhone,
      notes,
      status: 'Order Placed',
      statusUpdatedAt: now,
      statusHistory: [
        {
          status: 'Order Placed',
          updatedAt: now,
          updatedBy: req.user._id,
          note: 'Order placed by customer'
        }
      ]
    });

    await createNotification({
      recipient: product.farmer,
      title: 'New Product Order Received',
      message: `${req.user.name} ordered ${orderQty} ${product.unit} of ${product.name} (₹${totalPrice}).`,
      type: 'order',
      relatedLink: '/orders'
    });

    const populated = await Order.findById(order._id)
      .populate('customer', 'name email phone')
      .populate('farmer', 'name email phone farmName farmLocation')
      .populate('product', 'name price unit image category');

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update order / shipping status (Farmer/Admin manages workflow; Customer may only cancel placed orders)
// @route   PUT /api/orders/:id/status
// @access  Private (user, farmer, admin)
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { status, note = '' } = req.body;
    const order = await Order.findById(req.params.id).populate('product', 'name unit');
    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    const isCustomer = order.customer.toString() === req.user._id.toString();
    const isFarmer = order.farmer.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isCustomer && !isFarmer && !isAdmin) {
      res.status(403);
      throw new Error('Not authorized to update this order');
    }

    // Customers must NEVER modify shipping status; they may only cancel before acceptance
    if (isCustomer && !isAdmin && !isFarmer) {
      if (status !== 'Cancelled' || !INITIAL_PENDING_STATUSES.includes(order.status)) {
        res.status(403);
        throw new Error('Customers cannot modify shipping status and may only cancel newly placed orders');
      }
    } else {
      const normalizedStatus = status === 'Accepted' ? 'Order Accepted' : status;
      const farmerAllowed = [...SHIPPING_STATUSES, 'Rejected'];

      if (!farmerAllowed.includes(normalizedStatus)) {
        res.status(400);
        throw new Error(`Invalid status. Allowed: ${farmerAllowed.join(', ')}`);
      }

      if (TERMINAL_STATUSES.includes(order.status)) {
        res.status(400);
        throw new Error(`Cannot change status of a ${order.status.toLowerCase()} order`);
      }

      // Shipping progression is locked until the order is accepted
      const isShippingStep = ['Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered'].includes(
        normalizedStatus
      );
      if (isShippingStep && INITIAL_PENDING_STATUSES.includes(order.status)) {
        res.status(400);
        throw new Error('Order must be accepted before updating shipping status');
      }

      const wasOpen = !TERMINAL_STATUSES.includes(order.status);
      const now = new Date();
      order.status = normalizedStatus;
      order.statusUpdatedAt = now;
      order.statusHistory.push({
        status: normalizedStatus,
        updatedAt: now,
        updatedBy: req.user._id,
        note
      });
      await order.save();

      if (wasOpen && normalizedStatus === 'Rejected' && order.product) {
        await Product.findByIdAndUpdate(order.product._id, {
          $inc: { quantity: order.quantity },
          $set: { isAvailable: true }
        });
      }

      await createNotification({
        recipient: order.customer,
        title: `Order ${normalizedStatus}`,
        message: `Your order for ${order.product?.name || 'product'} is now "${normalizedStatus}".`,
        type: 'order',
        relatedLink: '/orders'
      });

      return res.json({
        success: true,
        message: `Order status updated to ${normalizedStatus}`,
        data: order
      });
    }

    // Customer cancellation branch
    const now = new Date();
    order.status = 'Cancelled';
    order.statusUpdatedAt = now;
    order.statusHistory.push({
      status: 'Cancelled',
      updatedAt: now,
      updatedBy: req.user._id,
      note: note || 'Cancelled by customer'
    });
    await order.save();

    if (order.product) {
      await Product.findByIdAndUpdate(order.product._id, {
        $inc: { quantity: order.quantity },
        $set: { isAvailable: true }
      });
    }

    await createNotification({
      recipient: order.farmer,
      title: 'Order Cancelled',
      message: `${req.user.name} cancelled the order for ${order.product?.name || 'product'}.`,
      type: 'order',
      relatedLink: '/orders'
    });

    res.json({
      success: true,
      message: 'Order cancelled successfully',
      data: order
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mock payment for an order
// @route   PUT /api/orders/:id/pay
// @access  Private (user, farmer)
export const payOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('product', 'name');
    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    if (order.customer.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Only the ordering customer can pay for this order');
    }

    if (TERMINAL_STATUSES.includes(order.status)) {
      res.status(400);
      throw new Error('Cannot pay for a rejected or cancelled order');
    }

    if (order.paymentStatus === 'Paid') {
      res.status(400);
      throw new Error('Order is already paid');
    }

    order.paymentStatus = 'Paid';
    order.transactionId = `TXN-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    order.paidAt = new Date();
    await order.save();

    await createNotification({
      recipient: order.farmer,
      title: 'Order Payment Completed',
      message: `Payment received (${order.transactionId}) for ${order.product?.name || 'order'}.`,
      type: 'order',
      relatedLink: '/orders'
    });

    res.json({
      success: true,
      message: 'Payment successful',
      data: order
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete an order (Admin only)
// @route   DELETE /api/orders/:id
// @access  Private (admin)
export const deleteOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    await order.deleteOne();

    res.json({
      success: true,
      message: 'Order deleted successfully',
      data: { _id: order._id }
    });
  } catch (error) {
    next(error);
  }
};
