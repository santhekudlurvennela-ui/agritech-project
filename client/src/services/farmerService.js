import api from './api';

export const getFarmerDashboard = async () => {
  const response = await api.get('/farmer/dashboard');
  return response.data;
};
