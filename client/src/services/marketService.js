import api from './api';

export const getMarketPrices = async (params = {}) => {
  const response = await api.get('/market-prices', { params });
  return response.data;
};

export const compareCropMarkets = async (cropName) => {
  const response = await api.get('/market-prices/compare', { params: { cropName } });
  return response.data;
};

export const evaluateSellingPrice = async (payload) => {
  const response = await api.post('/market-prices/evaluate-price', payload);
  return response.data;
};

export const getMyPriceAlerts = async () => {
  const response = await api.get('/market-prices/alerts');
  return response.data;
};

export const upsertPriceAlert = async (payload) => {
  const response = await api.post('/market-prices/alerts', payload);
  return response.data;
};

export const deletePriceAlert = async (id) => {
  const response = await api.delete(`/market-prices/alerts/${id}`);
  return response.data;
};
