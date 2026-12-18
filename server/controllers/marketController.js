import MarketPrice from '../models/MarketPrice.js';
import PriceAlert from '../models/PriceAlert.js';
import { getPaginationParams, buildPaginatedResponse } from '../utils/pagination.js';
import { createNotification } from '../utils/notificationHelper.js';

// @desc    Get crop-wise market prices with search, category, state, district, market, and demand filters
// @route   GET /api/market-prices
// @access  Private (farmer, admin, user)
export const getMarketPrices = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search, category, state, district, market, demandLevel } = req.query;

    const filter = {};
    if (search) {
      filter.$or = [
        { cropName: { $regex: search, $options: 'i' } },
        { market: { $regex: search, $options: 'i' } },
        { district: { $regex: search, $options: 'i' } }
      ];
    }
    if (category) filter.category = category;
    if (state) filter.state = state;
    if (district) filter.district = district;
    if (market) filter.market = market;
    if (demandLevel) filter.demandLevel = demandLevel;

    const [items, total, crops, categories, states, districts, markets] = await Promise.all([
      MarketPrice.find(filter).sort({ lastUpdated: -1, cropName: 1 }).skip(skip).limit(limit),
      MarketPrice.countDocuments(filter),
      MarketPrice.distinct('cropName'),
      MarketPrice.distinct('category'),
      MarketPrice.distinct('state'),
      MarketPrice.distinct('district', state ? { state } : {}),
      MarketPrice.distinct('market', district ? { district } : state ? { state } : {})
    ]);

    const enrichedItems = items.map((doc) => {
      const obj = doc.toObject();
      return {
        ...obj,
        minPricePerQuintal: Number((obj.minPricePerKg * 100).toFixed(2)),
        maxPricePerQuintal: Number((obj.maxPricePerKg * 100).toFixed(2)),
        avgPricePerQuintal: Number((obj.avgPricePerKg * 100).toFixed(2))
      };
    });

    res.json({
      success: true,
      message: 'Market prices retrieved successfully',
      data: {
        ...buildPaginatedResponse(enrichedItems, total, page, limit),
        filters: {
          crops: crops.sort(),
          categories: categories.sort(),
          states: states.sort(),
          districts: districts.sort(),
          markets: markets.sort()
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Compare prices of a crop across markets + return daily & historical trends
// @route   GET /api/market-prices/compare
// @access  Private
export const compareCropMarkets = async (req, res, next) => {
  try {
    const { cropName } = req.query;
    if (!cropName) {
      res.status(400);
      throw new Error('cropName query parameter is required');
    }

    const records = await MarketPrice.find({
      cropName: { $regex: `^${cropName.trim()}$`, $options: 'i' }
    }).sort({ avgPricePerKg: -1 });

    if (!records.length) {
      return res.json({
        success: true,
        message: 'No market comparison records found for this crop',
        data: {
          cropName,
          markets: [],
          summary: null,
          dailyTrends: [],
          historicalTrends: []
        }
      });
    }

    const minOverall = Math.min(...records.map((r) => r.minPricePerKg));
    const maxOverall = Math.max(...records.map((r) => r.maxPricePerKg));
    const avgOverall = Number(
      (records.reduce((sum, r) => sum + r.avgPricePerKg, 0) / records.length).toFixed(2)
    );
    const bestMarket = records[0]; // sorted descending by avgPricePerKg

    res.json({
      success: true,
      message: 'Market comparison retrieved successfully',
      data: {
        cropName: records[0].cropName,
        category: records[0].category,
        demandLevel: bestMarket.demandLevel,
        isEstimatedDemand: bestMarket.isEstimatedDemand,
        trend: bestMarket.trend,
        dataSource: bestMarket.dataSource,
        lastUpdated: bestMarket.lastUpdated,
        markets: records.map((r) => ({
          _id: r._id,
          market: r.market,
          district: r.district,
          state: r.state,
          minPricePerKg: r.minPricePerKg,
          maxPricePerKg: r.maxPricePerKg,
          avgPricePerKg: r.avgPricePerKg,
          minPricePerQuintal: Number((r.minPricePerKg * 100).toFixed(2)),
          maxPricePerQuintal: Number((r.maxPricePerKg * 100).toFixed(2)),
          avgPricePerQuintal: Number((r.avgPricePerKg * 100).toFixed(2)),
          demandLevel: r.demandLevel,
          trend: r.trend,
          priceChangePercent: r.priceChangePercent,
          lastUpdated: r.lastUpdated
        })),
        summary: {
          minPricePerKg: minOverall,
          maxPricePerKg: maxOverall,
          avgPricePerKg: avgOverall,
          bestMarketName: `${bestMarket.market} (${bestMarket.district})`,
          bestMarketAvgPerKg: bestMarket.avgPricePerKg
        },
        dailyTrends: bestMarket.dailyTrends || [],
        historicalTrends: bestMarket.historicalTrends || []
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Evaluate farmer's preferred selling price against market average (read-only advice)
// @route   POST /api/market-prices/evaluate-price
// @access  Private (farmer, admin)
export const evaluateSellingPrice = async (req, res, next) => {
  try {
    const { cropName, preferredPrice } = req.body;
    const numericPrice = Number(preferredPrice);

    if (!cropName || Number.isNaN(numericPrice) || numericPrice <= 0) {
      res.status(400);
      throw new Error('Valid cropName and positive preferredPrice are required');
    }

    const records = await MarketPrice.find({
      cropName: { $regex: `^${cropName.trim()}$`, $options: 'i' }
    });

    if (!records.length) {
      res.status(404);
      throw new Error(`No market price reference found for ${cropName}`);
    }

    const minMarketPrice = Math.min(...records.map((r) => r.minPricePerKg));
    const maxMarketPrice = Math.max(...records.map((r) => r.maxPricePerKg));
    const avgMarketPrice = Number(
      (records.reduce((sum, r) => sum + r.avgPricePerKg, 0) / records.length).toFixed(2)
    );

    const diffPercent = Number((((numericPrice - avgMarketPrice) / avgMarketPrice) * 100).toFixed(1));
    const topRecord = [...records].sort((a, b) => b.avgPricePerKg - a.avgPricePerKg)[0];

    let position = 'Near Market Average';
    let recommendation = `Your price (₹${numericPrice}/kg) is aligned with the current market average (₹${avgMarketPrice}/kg).`;

    if (diffPercent < -8) {
      position = 'Below Market Average';
      recommendation =
        topRecord.demandLevel === 'High'
          ? `Demand for ${topRecord.cropName} is High (${topRecord.trend}). You may raise your price closer to ₹${avgMarketPrice}/kg–₹${topRecord.avgPricePerKg}/kg in ${topRecord.market} without hurting sales.`
          : `Your price is ${Math.abs(diffPercent)}% below market average, which can help move inventory faster.`;
    } else if (diffPercent > 8) {
      position = 'Above Market Average';
      recommendation =
        topRecord.demandLevel === 'Low'
          ? `Demand is currently Low. Consider pricing nearer ₹${avgMarketPrice}/kg or targeting ${topRecord.market} (avg ₹${topRecord.avgPricePerKg}/kg) to stay competitive.`
          : `Your price is ${diffPercent}% above average. Highlight organic quality or sell in ${topRecord.market} (max ₹${topRecord.maxPricePerKg}/kg).`;
    }

    res.json({
      success: true,
      message: 'Selling price evaluated successfully',
      data: {
        cropName: topRecord.cropName,
        preferredPrice: numericPrice,
        minMarketPrice,
        avgMarketPrice,
        maxMarketPrice,
        demandLevel: topRecord.demandLevel,
        isEstimatedDemand: topRecord.isEstimatedDemand,
        trend: topRecord.trend,
        bestMarket: `${topRecord.market} (₹${topRecord.avgPricePerKg}/kg avg)`,
        diffPercent,
        position,
        recommendation
      }
    });
  } catch (error) {
    next(error);
  }
};

// Evaluate live alert insights from current MarketPrice collection for farmer's subscribed crops
const computeTriggeredOpportunities = async (alerts) => {
  if (!alerts.length) return [];

  const cropNames = alerts.map((a) => a.cropName);
  const marketRows = await MarketPrice.find({ cropName: { $in: cropNames } });

  const grouped = new Map();
  for (const row of marketRows) {
    const key = row.cropName.toLowerCase();
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(row);
  }

  const opportunities = [];
  for (const alert of alerts) {
    if (!alert.isActive) continue;
    const rows = grouped.get(alert.cropName.toLowerCase()) || [];
    if (!rows.length) continue;

    const sorted = [...rows].sort((a, b) => b.avgPricePerKg - a.avgPricePerKg);
    const top = sorted[0];
    const lowest = sorted[sorted.length - 1];

    if (alert.notifyOnPriceRise && top.priceChangePercent >= 5) {
      opportunities.push({
        cropName: top.cropName,
        type: 'Price Increase',
        severity: 'success',
        message: `${top.cropName} price rose by +${top.priceChangePercent}% (avg ₹${top.avgPricePerKg}/kg in ${top.market}).`
      });
    }
    if (alert.notifyOnPriceDrop && rows.some((r) => r.priceChangePercent <= -5)) {
      const dropping = rows.find((r) => r.priceChangePercent <= -5);
      opportunities.push({
        cropName: dropping.cropName,
        type: 'Price Drop',
        severity: 'danger',
        message: `${dropping.cropName} dropped ${dropping.priceChangePercent}% in ${dropping.market} (₹${dropping.avgPricePerKg}/kg).`
      });
    }
    if (alert.notifyOnHighDemand && top.demandLevel === 'High') {
      opportunities.push({
        cropName: top.cropName,
        type: 'High Demand',
        severity: 'warning',
        message: `${top.cropName} is experiencing High Demand (estimated) across ${top.state}.`
      });
    }
    if (alert.notifyOnBetterMarket && sorted.length > 1 && top.avgPricePerKg - lowest.avgPricePerKg >= 4) {
      opportunities.push({
        cropName: top.cropName,
        type: 'Better Market Opportunity',
        severity: 'info',
        message: `${top.market} pays ₹${top.avgPricePerKg}/kg avg vs ₹${lowest.avgPricePerKg}/kg in ${lowest.market}.`
      });
    }
  }

  return opportunities;
};

// @desc    Get farmer's preferred crop price alerts + active opportunity insights
// @route   GET /api/market-prices/alerts
// @access  Private (farmer)
export const getMyPriceAlerts = async (req, res, next) => {
  try {
    const alerts = await PriceAlert.find({ farmer: req.user._id }).sort({ createdAt: -1 });
    const opportunities = await computeTriggeredOpportunities(alerts);

    res.json({
      success: true,
      message: 'Price alert preferences retrieved successfully',
      data: {
        alerts,
        opportunities
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Subscribe or update crop market price alert preferences
// @route   POST /api/market-prices/alerts
// @access  Private (farmer)
export const upsertPriceAlert = async (req, res, next) => {
  try {
    const {
      cropName,
      preferredMarket = '',
      notifyOnPriceRise = true,
      notifyOnPriceDrop = true,
      notifyOnHighDemand = true,
      notifyOnBetterMarket = true
    } = req.body;

    if (!cropName) {
      res.status(400);
      throw new Error('cropName is required');
    }

    const alert = await PriceAlert.findOneAndUpdate(
      { farmer: req.user._id, cropName: cropName.trim() },
      {
        farmer: req.user._id,
        cropName: cropName.trim(),
        preferredMarket,
        notifyOnPriceRise,
        notifyOnPriceDrop,
        notifyOnHighDemand,
        notifyOnBetterMarket,
        isActive: true
      },
      { new: true, upsert: true, runValidators: true }
    );

    const opportunities = await computeTriggeredOpportunities([alert]);
    if (opportunities.length > 0) {
      await createNotification({
        recipient: req.user._id,
        title: `Market Alert: ${alert.cropName}`,
        message: opportunities[0].message,
        type: 'deal',
        relatedLink: '/farmer/market-prices'
      });
    }

    res.status(201).json({
      success: true,
      message: `Market alert saved for ${alert.cropName}`,
      data: { alert, opportunities }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a crop price alert subscription
// @route   DELETE /api/market-prices/alerts/:id
// @access  Private (farmer)
export const deletePriceAlert = async (req, res, next) => {
  try {
    const alert = await PriceAlert.findById(req.params.id);
    if (!alert) {
      res.status(404);
      throw new Error('Price alert not found');
    }

    if (alert.farmer.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete this alert');
    }

    await alert.deleteOne();

    res.json({
      success: true,
      message: 'Price alert removed',
      data: { _id: alert._id }
    });
  } catch (error) {
    next(error);
  }
};
