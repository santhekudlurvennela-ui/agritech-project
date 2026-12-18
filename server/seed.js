import dotenv from 'dotenv';
import connectDB from './config/db.js';
import User from './models/User.js';
import Product from './models/Product.js';
import Order from './models/Order.js';
import Land from './models/Land.js';
import LeaseRequest from './models/LeaseRequest.js';
import Complaint from './models/Complaint.js';
import Notification from './models/Notification.js';
import MarketPrice from './models/MarketPrice.js';
import PriceAlert from './models/PriceAlert.js';

dotenv.config();

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

const buildTrends = (baseAvg, minDelta, maxDelta, step = 1) => {
  const dailyTrends = [6, 5, 4, 3, 2, 1, 0].map((d, idx) => {
    const dt = daysAgo(d);
    const avg = Math.max(5, Number((baseAvg + (idx - 3) * step).toFixed(2)));
    return {
      label: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      date: dt,
      minPricePerKg: Math.max(2, Number((avg - minDelta).toFixed(2))),
      maxPricePerKg: Number((avg + maxDelta).toFixed(2)),
      avgPricePerKg: avg
    };
  });

  const historicalTrends = [5, 4, 3, 2, 1, 0].map((mAgo, idx) => {
    const dt = new Date();
    dt.setMonth(dt.getMonth() - mAgo);
    const avg = Math.max(5, Number((baseAvg - 4 + idx * 1.2).toFixed(2)));
    return {
      label: dt.toLocaleString('en-US', { month: 'short' }),
      date: dt,
      minPricePerKg: Math.max(2, Number((avg - minDelta).toFixed(2))),
      maxPricePerKg: Number((avg + maxDelta).toFixed(2)),
      avgPricePerKg: avg
    };
  });

  return { dailyTrends, historicalTrends };
};

const seedData = async () => {
  try {
    await connectDB();

    await Promise.all([
      User.deleteMany({}),
      Product.deleteMany({}),
      Order.deleteMany({}),
      Land.deleteMany({}),
      LeaseRequest.deleteMany({}),
      Complaint.deleteMany({}),
      Notification.deleteMany({}),
      MarketPrice.deleteMany({}),
      PriceAlert.deleteMany({})
    ]);

    const admin = await User.create({
      name: 'System Admin',
      email: 'admin@agritech.com',
      password: 'password123',
      role: 'admin',
      phone: '+91-9800000001',
      address: 'AgriTech HQ, Pune'
    });

    const farmer1 = await User.create({
      name: 'Rajesh Patil',
      email: 'farmer@agritech.com',
      password: 'password123',
      role: 'farmer',
      phone: '+91-9811111111',
      address: 'Plot 14, Nashik Road, Maharashtra',
      farmName: 'Green Valley Organic Farm',
      farmLocation: 'Nashik, Maharashtra',
      specialization: 'Organic Vegetables, Pulses & Fresh Fruits',
      farmBio: 'Family-run zero-pesticide farm supplying fresh harvest directly to households and retailers.'
    });

    const farmer2 = await User.create({
      name: 'Priya Deshmukh',
      email: 'priya.farmer@agritech.com',
      password: 'password123',
      role: 'farmer',
      phone: '+91-9822222222',
      address: 'Village Baramati, Pune District',
      farmName: 'Sahyadri Grain & Dairy Co-op',
      farmLocation: 'Baramati, Maharashtra',
      specialization: 'Millets, Basmati Grains & Heirloom Seeds',
      farmBio: 'Sustainable rain-fed grain cultivation and certified heirloom seed producer.'
    });

    const customer = await User.create({
      name: 'Asha Verma',
      email: 'customer@agritech.com',
      password: 'password123',
      role: 'user',
      phone: '+91-9833333333',
      address: '42 MG Road, Kothrud, Pune'
    });

    const landowner = await User.create({
      name: 'Vikram Kulkarni',
      email: 'landowner@agritech.com',
      password: 'password123',
      role: 'landowner',
      phone: '+91-9844444444',
      address: 'Satara Highway, Maharashtra'
    });

    // Products with initialStock & harvestDate for sales summary calculations
    const products = await Product.create([
      {
        farmer: farmer1._id,
        name: 'Organic Vine Tomatoes',
        description: 'Sun-ripened chemical-free red tomatoes harvested fresh from drip-irrigated beds.',
        category: 'Vegetables',
        price: 36,
        unit: 'kg',
        quantity: 85,
        initialStock: 150,
        harvestDate: daysAgo(2),
        isAvailable: true,
        dealType: 'daily',
        discountPercent: 10,
        isSurplus: false,
        location: 'Nashik, Maharashtra'
      },
      {
        farmer: farmer1._id,
        name: 'Surplus Alphonso Mangoes (Grade B)',
        description: 'Peak-sweetness mangoes ideal for pulp, juice, and home kitchens.',
        category: 'Fruits',
        price: 180,
        unit: 'kg',
        quantity: 45,
        initialStock: 65,
        harvestDate: daysAgo(3),
        isAvailable: true,
        dealType: 'daily',
        discountPercent: 25,
        isSurplus: true,
        surplusNote: 'Bumper harvest surplus — 25% off to prevent post-harvest wastage.',
        location: 'Nashik, Maharashtra'
      },
      {
        farmer: farmer1._id,
        name: 'Unpolished Tur Dal (Pigeon Pea)',
        description: 'Naturally sun-dried protein-rich pulses without artificial oil or marble polish.',
        category: 'Pulses',
        price: 132,
        unit: 'kg',
        quantity: 140,
        initialStock: 200,
        harvestDate: daysAgo(12),
        isAvailable: true,
        dealType: 'weekly',
        discountPercent: 8,
        isSurplus: false,
        location: 'Nashik, Maharashtra'
      },
      {
        farmer: farmer1._id,
        name: 'Surplus Red Onions (Bulk Sack)',
        description: 'Freshly cured Nashik red onions available at bulk clearance rates.',
        category: 'Vegetables',
        price: 28,
        unit: 'kg',
        quantity: 380,
        initialStock: 500,
        harvestDate: daysAgo(8),
        isAvailable: true,
        dealType: 'weekly',
        discountPercent: 20,
        isSurplus: true,
        surplusNote: 'Cold-storage clearing surplus — best for bulk buyers and restaurants.',
        location: 'Nashik, Maharashtra'
      },
      {
        farmer: farmer2._id,
        name: 'Aged Indrayani Rice',
        description: 'Aromatic short-grain local rice milled cleanly without polishing.',
        category: 'Grains',
        price: 78,
        unit: 'kg',
        quantity: 260,
        initialStock: 300,
        harvestDate: daysAgo(25),
        isAvailable: true,
        dealType: 'weekly',
        discountPercent: 10,
        isSurplus: false,
        location: 'Baramati, Maharashtra'
      },
      {
        farmer: farmer2._id,
        name: 'A2 Gir Cow Ghee',
        description: 'Traditional bilona-churned pure A2 ghee in glass jars.',
        category: 'Dairy',
        price: 950,
        unit: 'liter',
        quantity: 25,
        initialStock: 25,
        harvestDate: daysAgo(5),
        isAvailable: true,
        dealType: 'none',
        discountPercent: 0,
        isSurplus: false,
        location: 'Baramati, Maharashtra'
      }
    ]);

    // Agricultural lands (both landowner and farmer1 list farmland for lease)
    const lands = await Land.create([
      {
        landowner: landowner._id,
        title: '6-Acre Irrigated Black Soil Farm',
        description: 'Level black cotton soil plot with 24x7 drip irrigation lines and paved tractor access.',
        location: 'Satara, Maharashtra',
        areaInAcres: 6,
        leasePricePerMonth: 15000,
        soilType: 'Black',
        waterSource: 'Canal + Borewell',
        isAvailable: true
      },
      {
        landowner: landowner._id,
        title: '3.5-Acre Riverbank Alluvial Plot',
        description: 'Fertile silt-rich land ideal for vegetable farming, strawberries, or polyhouse setup.',
        location: 'Wai, Maharashtra',
        areaInAcres: 3.5,
        leasePricePerMonth: 11500,
        soilType: 'Alluvial',
        waterSource: 'River Lift Irrigation',
        isAvailable: true
      },
      {
        landowner: farmer1._id,
        title: '4-Acre Nashik Drip-Irrigated Plot',
        description: 'Sub-lease parcel next to Green Valley Organic Farm with solar pump and storage shed.',
        location: 'Nashik, Maharashtra',
        areaInAcres: 4,
        leasePricePerMonth: 12500,
        soilType: 'Loamy',
        waterSource: 'Solar Borewell + Farm Pond',
        isAvailable: true
      }
    ]);

    // Seed orders across multiple statuses & recent months for realistic revenue/charts
    const twoMonthsAgo = daysAgo(62);
    const oneMonthAgo = daysAgo(31);
    const tenDaysAgo = daysAgo(10);
    const twoDaysAgo = daysAgo(2);

    await Order.create([
      {
        customer: customer._id,
        farmer: farmer1._id,
        product: products[0]._id, // Tomatoes: 40 sold here + 25 below = 65 sold (150 - 65 = 85)
        quantity: 40,
        unitPrice: 32.4,
        totalPrice: 1296,
        shippingAddress: customer.address,
        contactPhone: customer.phone,
        notes: 'Pack in ventilated crates.',
        status: 'Delivered',
        statusUpdatedAt: oneMonthAgo,
        statusHistory: [
          { status: 'Order Placed', updatedAt: twoMonthsAgo, updatedBy: customer._id, note: 'Order placed' },
          { status: 'Order Accepted', updatedAt: twoMonthsAgo, updatedBy: farmer1._id, note: 'Accepted' },
          { status: 'Shipped', updatedAt: oneMonthAgo, updatedBy: farmer1._id, note: 'Dispatched' },
          { status: 'Delivered', updatedAt: oneMonthAgo, updatedBy: farmer1._id, note: 'Delivered to buyer' }
        ],
        paymentStatus: 'Paid',
        transactionId: 'TXN-SEED-1001',
        paidAt: twoMonthsAgo,
        createdAt: twoMonthsAgo
      },
      {
        customer: customer._id,
        farmer: farmer1._id,
        product: products[0]._id,
        quantity: 25,
        unitPrice: 32.4,
        totalPrice: 810,
        shippingAddress: customer.address,
        contactPhone: customer.phone,
        notes: 'Morning slot preferred.',
        status: 'Shipped',
        statusUpdatedAt: twoDaysAgo,
        statusHistory: [
          { status: 'Order Placed', updatedAt: tenDaysAgo, updatedBy: customer._id },
          { status: 'Order Accepted', updatedAt: tenDaysAgo, updatedBy: farmer1._id },
          { status: 'Processing', updatedAt: daysAgo(5), updatedBy: farmer1._id },
          { status: 'Packed', updatedAt: daysAgo(3), updatedBy: farmer1._id },
          { status: 'Shipped', updatedAt: twoDaysAgo, updatedBy: farmer1._id }
        ],
        paymentStatus: 'Paid',
        transactionId: 'TXN-SEED-1002',
        paidAt: tenDaysAgo,
        createdAt: oneMonthAgo
      },
      {
        customer: customer._id,
        farmer: farmer1._id,
        product: products[1]._id, // Mangoes: 20 sold (65 - 20 = 45)
        quantity: 20,
        unitPrice: 135,
        totalPrice: 2700,
        shippingAddress: customer.address,
        contactPhone: customer.phone,
        status: 'Delivered',
        statusUpdatedAt: daysAgo(6),
        statusHistory: [
          { status: 'Order Placed', updatedAt: tenDaysAgo, updatedBy: customer._id },
          { status: 'Order Accepted', updatedAt: tenDaysAgo, updatedBy: farmer1._id },
          { status: 'Delivered', updatedAt: daysAgo(6), updatedBy: farmer1._id }
        ],
        paymentStatus: 'Paid',
        transactionId: 'TXN-SEED-1003',
        paidAt: tenDaysAgo,
        createdAt: tenDaysAgo
      },
      {
        customer: customer._id,
        farmer: farmer1._id,
        product: products[2]._id, // Tur Dal: 60 sold (200 - 60 = 140)
        quantity: 60,
        unitPrice: 121.44,
        totalPrice: 7286.4,
        shippingAddress: customer.address,
        contactPhone: customer.phone,
        status: 'Order Accepted',
        statusUpdatedAt: twoDaysAgo,
        statusHistory: [
          { status: 'Order Placed', updatedAt: daysAgo(4), updatedBy: customer._id },
          { status: 'Order Accepted', updatedAt: twoDaysAgo, updatedBy: farmer1._id }
        ],
        paymentStatus: 'Paid',
        transactionId: 'TXN-SEED-1004',
        paidAt: daysAgo(3),
        createdAt: daysAgo(4)
      },
      {
        customer: customer._id,
        farmer: farmer1._id,
        product: products[3]._id, // Onions: 120 sold (500 - 120 = 380)
        quantity: 120,
        unitPrice: 22.4,
        totalPrice: 2688,
        shippingAddress: customer.address,
        contactPhone: customer.phone,
        status: 'Order Placed',
        statusUpdatedAt: daysAgo(1),
        statusHistory: [
          { status: 'Order Placed', updatedAt: daysAgo(1), updatedBy: customer._id }
        ],
        paymentStatus: 'Unpaid',
        createdAt: daysAgo(1)
      },
      {
        customer: customer._id,
        farmer: farmer2._id,
        product: products[4]._id,
        quantity: 40,
        unitPrice: 70.2,
        totalPrice: 2808,
        shippingAddress: customer.address,
        contactPhone: customer.phone,
        status: 'Order Placed',
        statusUpdatedAt: daysAgo(1),
        statusHistory: [
          { status: 'Order Placed', updatedAt: daysAgo(1), updatedBy: customer._id }
        ],
        paymentStatus: 'Unpaid',
        createdAt: daysAgo(1)
      }
    ]);

    // Lease Requests: both farmer-to-landowner and customer-to-farmer
    await LeaseRequest.create([
      {
        land: lands[0]._id,
        farmer: farmer1._id,
        landowner: landowner._id,
        durationMonths: 12,
        offeredPricePerMonth: 14500,
        intendedCrop: 'Organic Tomatoes & Sweet Corn',
        startDate: new Date('2027-01-15'),
        message: 'Looking for a 1-year renewable organic vegetable lease.',
        status: 'Pending'
      },
      {
        land: lands[2]._id,
        farmer: customer._id,
        landowner: farmer1._id,
        durationMonths: 6,
        offeredPricePerMonth: 12500,
        intendedCrop: 'Tur Dal & Organic Herbs',
        startDate: new Date('2027-02-01'),
        message: 'Interested in leasing your Nashik drip-irrigated plot for seasonal herbs.',
        status: 'Pending'
      }
    ]);

    // Market Price & Crop Demand Demo Data (including exact comparison examples)
    const now = new Date();
    await MarketPrice.create([
      {
        cropName: 'Tomato',
        category: 'Vegetables',
        state: 'Andhra Pradesh',
        district: 'Kadapa',
        market: 'Kadapa',
        minPricePerKg: 20,
        maxPricePerKg: 40,
        avgPricePerKg: 30,
        demandLevel: 'High',
        isEstimatedDemand: true,
        trend: 'Rising',
        priceChangePercent: 12.5,
        dataSource: 'AgriTech Reference Market Feed (Demo Data)',
        ...buildTrends(30, 8, 9, 1.1),
        lastUpdated: now
      },
      {
        cropName: 'Tomato',
        category: 'Vegetables',
        state: 'Andhra Pradesh',
        district: 'Kurnool',
        market: 'Kurnool',
        minPricePerKg: 22,
        maxPricePerKg: 38,
        avgPricePerKg: 29,
        demandLevel: 'High',
        isEstimatedDemand: true,
        trend: 'Rising',
        priceChangePercent: 9.2,
        dataSource: 'AgriTech Reference Market Feed (Demo Data)',
        ...buildTrends(29, 7, 8, 0.9),
        lastUpdated: now
      },
      {
        cropName: 'Tomato',
        category: 'Vegetables',
        state: 'Andhra Pradesh',
        district: 'Tirupati',
        market: 'Tirupati',
        minPricePerKg: 25,
        maxPricePerKg: 42,
        avgPricePerKg: 34,
        demandLevel: 'High',
        isEstimatedDemand: true,
        trend: 'Rising',
        priceChangePercent: 14.0,
        dataSource: 'AgriTech Reference Market Feed (Demo Data)',
        ...buildTrends(34, 8, 8, 1.3),
        lastUpdated: now
      },
      {
        cropName: 'Tomato',
        category: 'Vegetables',
        state: 'Maharashtra',
        district: 'Nashik',
        market: 'Lasalgaon APMC',
        minPricePerKg: 24,
        maxPricePerKg: 41,
        avgPricePerKg: 33,
        demandLevel: 'High',
        isEstimatedDemand: true,
        trend: 'Rising',
        priceChangePercent: 10.8,
        dataSource: 'AgriTech Reference Market Feed (Demo Data)',
        ...buildTrends(33, 8, 7, 1.0),
        lastUpdated: now
      },
      {
        cropName: 'Onion',
        category: 'Vegetables',
        state: 'Maharashtra',
        district: 'Nashik',
        market: 'Lasalgaon APMC',
        minPricePerKg: 18,
        maxPricePerKg: 32,
        avgPricePerKg: 25,
        demandLevel: 'Medium',
        isEstimatedDemand: true,
        trend: 'Stable',
        priceChangePercent: 1.8,
        dataSource: 'AgriTech Reference Market Feed (Demo Data)',
        ...buildTrends(25, 6, 7, 0.4),
        lastUpdated: now
      },
      {
        cropName: 'Onion',
        category: 'Vegetables',
        state: 'Andhra Pradesh',
        district: 'Kurnool',
        market: 'Kurnool',
        minPricePerKg: 16,
        maxPricePerKg: 28,
        avgPricePerKg: 22,
        demandLevel: 'Medium',
        isEstimatedDemand: true,
        trend: 'Stable',
        priceChangePercent: -1.2,
        dataSource: 'AgriTech Reference Market Feed (Demo Data)',
        ...buildTrends(22, 5, 6, 0.2),
        lastUpdated: now
      },
      {
        cropName: 'Potato',
        category: 'Vegetables',
        state: 'Maharashtra',
        district: 'Pune',
        market: 'Gultekdi Market Yard',
        minPricePerKg: 14,
        maxPricePerKg: 24,
        avgPricePerKg: 19,
        demandLevel: 'Low',
        isEstimatedDemand: true,
        trend: 'Falling',
        priceChangePercent: -6.4,
        dataSource: 'AgriTech Reference Market Feed (Demo Data)',
        ...buildTrends(19, 5, 5, -0.5),
        lastUpdated: now
      },
      {
        cropName: 'Potato',
        category: 'Vegetables',
        state: 'Andhra Pradesh',
        district: 'Kadapa',
        market: 'Kadapa',
        minPricePerKg: 15,
        maxPricePerKg: 23,
        avgPricePerKg: 18,
        demandLevel: 'Low',
        isEstimatedDemand: true,
        trend: 'Falling',
        priceChangePercent: -5.5,
        dataSource: 'AgriTech Reference Market Feed (Demo Data)',
        ...buildTrends(18, 3, 5, -0.4),
        lastUpdated: now
      },
      {
        cropName: 'Tur Dal',
        category: 'Pulses',
        state: 'Maharashtra',
        district: 'Pune',
        market: 'Pune Grain Mandi',
        minPricePerKg: 112,
        maxPricePerKg: 142,
        avgPricePerKg: 128,
        demandLevel: 'High',
        isEstimatedDemand: true,
        trend: 'Rising',
        priceChangePercent: 7.5,
        dataSource: 'AgriTech Reference Market Feed (Demo Data)',
        ...buildTrends(128, 14, 14, 1.5),
        lastUpdated: now
      },
      {
        cropName: 'Tur Dal',
        category: 'Pulses',
        state: 'Andhra Pradesh',
        district: 'Kurnool',
        market: 'Kurnool',
        minPricePerKg: 108,
        maxPricePerKg: 136,
        avgPricePerKg: 122,
        demandLevel: 'High',
        isEstimatedDemand: true,
        trend: 'Rising',
        priceChangePercent: 6.1,
        dataSource: 'AgriTech Reference Market Feed (Demo Data)',
        ...buildTrends(122, 12, 12, 1.1),
        lastUpdated: now
      },
      {
        cropName: 'Wheat',
        category: 'Grains',
        state: 'Maharashtra',
        district: 'Satara',
        market: 'Satara Mandi',
        minPricePerKg: 28,
        maxPricePerKg: 38,
        avgPricePerKg: 33,
        demandLevel: 'Medium',
        isEstimatedDemand: true,
        trend: 'Stable',
        priceChangePercent: 2.0,
        dataSource: 'AgriTech Reference Market Feed (Demo Data)',
        ...buildTrends(33, 5, 5, 0.3),
        lastUpdated: now
      },
      {
        cropName: 'Alphonso Mango',
        category: 'Fruits',
        state: 'Maharashtra',
        district: 'Nashik',
        market: 'Nashik Fruit Market',
        minPricePerKg: 140,
        maxPricePerKg: 210,
        avgPricePerKg: 175,
        demandLevel: 'High',
        isEstimatedDemand: true,
        trend: 'Rising',
        priceChangePercent: 8.4,
        dataSource: 'AgriTech Reference Market Feed (Demo Data)',
        ...buildTrends(175, 25, 30, 2.5),
        lastUpdated: now
      }
    ]);

    await PriceAlert.create([
      {
        farmer: farmer1._id,
        cropName: 'Tomato',
        preferredMarket: 'Tirupati',
        notifyOnPriceRise: true,
        notifyOnPriceDrop: true,
        notifyOnHighDemand: true,
        notifyOnBetterMarket: true
      },
      {
        farmer: farmer1._id,
        cropName: 'Tur Dal',
        preferredMarket: 'Pune Grain Mandi',
        notifyOnPriceRise: true,
        notifyOnPriceDrop: false,
        notifyOnHighDemand: true,
        notifyOnBetterMarket: true
      }
    ]);

    await Complaint.create([
      {
        submittedBy: customer._id,
        subject: 'Add delivery slot preference at checkout',
        category: 'Platform Feedback',
        description: 'It would be helpful to pick morning or evening delivery slots when ordering fresh produce.',
        status: 'In Review',
        adminResponse: 'Thank you for the suggestion! Our team is evaluating scheduled delivery windows.',
        resolvedBy: admin._id
      },
      {
        submittedBy: farmer1._id,
        subject: 'Bulk buyer verification badge request',
        category: 'Other',
        description: 'Could verified organic farms get a highlight on the marketplace?',
        status: 'Open'
      }
    ]);

    await Notification.create([
      {
        recipient: farmer1._id,
        title: 'Market Opportunity: Tomato',
        message: 'Tirupati pays ₹34/kg avg vs ₹29/kg in Kurnool. Demand is High (estimated).',
        type: 'deal',
        relatedLink: '/farmer/market-prices'
      },
      {
        recipient: farmer1._id,
        title: 'New Land Lease Request',
        message: 'Asha Verma requested to lease "4-Acre Nashik Drip-Irrigated Plot" for 6 months.',
        type: 'lease',
        relatedLink: '/leases'
      },
      {
        recipient: customer._id,
        title: 'Order Shipped',
        message: 'Your order for Organic Vine Tomatoes is now "Shipped".',
        type: 'order',
        relatedLink: '/orders'
      },
      {
        recipient: landowner._id,
        title: 'New Land Lease Request',
        message: 'Rajesh Patil requested to lease "6-Acre Irrigated Black Soil Farm" for 12 months.',
        type: 'lease',
        relatedLink: '/leases'
      }
    ]);

    console.log('AgriTech database seeded successfully with Market Prices & Sales History!');
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

seedData();
