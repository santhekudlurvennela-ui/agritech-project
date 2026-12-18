import api from './api';

export const getLeaseRequests = async (params = {}) => {
  const response = await api.get('/leases', { params });
  return response.data;
};

export const createLeaseRequest = async (leaseData) => {
  const response = await api.post('/leases', leaseData);
  return response.data;
};

export const updateLeaseStatus = async (id, status) => {
  const response = await api.put(`/leases/${id}/status`, { status });
  return response.data;
};

export const payLeaseDeposit = async (id) => {
  const response = await api.put(`/leases/${id}/pay`);
  return response.data;
};
