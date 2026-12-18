import Product from '../models/Product.js';
import Order from '../models/Order.js';
import LeaseRequest from '../models/LeaseRequest.js';
import { attachProductSalesStats } from './productController.js';

const PENDING_ORDER_STATUSES = ['Pending', 'Order Placed'];
const ACTIVE_ORDER_STATUSES = [
  'Accepted',
  'Order Accepted',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery'
];

// @desc    Get live database-backed overview stats & charts for Farmer Dashboard
// @route   GET /api/farmer/dashboard
// @access  Private (farmer)
export const getFarmerDashboardOverview = async (req, res, next) => {
  try {
    const farmerId = req.user._id;

    const [products, orders, pendingLeaseRequests] = await Promise.all([
      Product.find({ farmer: farmerId }).sort({ createdAt: -1 }),
      Order.find({ farmer: farmerId })
        .populate('customer', 'name email phone')
        .populate('product', 'name unit price')
        .sort({ createdAt: -1 }),
      LeaseRequest.countDocuments({
        $or: [{ landowner: farmerId }, { farmer: farmerId }],
        status: 'Pending'
      })
    ]);

    const enrichedProducts = await attachProductSalesStats(products);

    let totalQuantitySold = 0;
    let remainingStock = 0;
    let totalStock = 0;
    let totalRevenue = 0;

    const productSales = enrichedProducts.map((p) => {
      totalQuantitySold += p.salesStats.soldQuantity;
      remainingStock += p.salesStats.remainingStock;
      totalStock += p.salesStats.totalStock;
      totalRevenue += p.salesStats.totalRevenue;

      return {
        _id: p._id,
        name: p.name,
        unit: p.unit,
        totalStock: p.salesStats.totalStock,
        soldQuantity: p.salesStats.soldQuantity,
        remainingStock: p.salesStats.remainingStock,
        revenue: p.salesStats.totalRevenue,
        ordersCount: p.salesStats.ordersCount,
        currentPrice: p.price
      };
    });

    const pendingOrders = orders.filter((o) => PENDING_ORDER_STATUSES.includes(o.status)).length;
    const activeOrders = orders.filter((o) => ACTIVE_ORDER_STATUSES.includes(o.status)).length;

    // Order status distribution
    const statusMap = new Map();
    orders.forEach((ord) => {
      const normalized =
        ord.status === 'Pending'
          ? 'Order Placed'
          : ord.status === 'Accepted'
            ? 'Order Accepted'
            : ord.status;
      statusMap.set(normalized, (statusMap.get(normalized) || 0) + 1);
    });
    const orderStatusDistribution = Array.from(statusMap.entries()).map(([status, count]) => ({
      status,
      count
    }));

    // Monthly revenue over the last 6 months (excluding Rejected/Cancelled)
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        label: d.toLocaleString('en-US', { month: 'short' }),
        revenue: 0,
        orders: 0
      });
    }
    const monthLookup = new Map(months.map((m) => [m.key, m]));

    orders.forEach((ord) => {
      if (['Rejected', 'Cancelled'].includes(ord.status)) return;
      const isCompletedSale = ord.status === 'Delivered' || ord.paymentStatus === 'Paid';
      if (!isCompletedSale) return;
      const dt = new Date(ord.createdAt);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      if (monthLookup.has(key)) {
        const entry = monthLookup.get(key);
        entry.revenue = Number((entry.revenue + ord.totalPrice).toFixed(2));
        entry.orders += 1;
      }
    });

    res.json({
      success: true,
      message: 'Farmer dashboard overview retrieved successfully',
      data: {
        cards: {
          totalProducts: products.length,
          totalQuantitySold,
          remainingStock,
          totalStock,
          totalRevenue: Number(totalRevenue.toFixed(2)),
          pendingOrders,
          activeOrders,
          pendingLeaseRequests
        },
        charts: {
          monthlyRevenue: months,
          productSales,
          orderStatusDistribution
        },
        recentOrders: orders.slice(0, 5)
      }
    });
  } catch (error) {
    next(error);
  }
};
