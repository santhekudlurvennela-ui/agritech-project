import api from './api';

export const getWeatherAdvisory = async (params = {}) => {
  const response = await api.get('/weather', { params });
  return response.data;
};
