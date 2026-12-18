import api from './api';

export const getComplaints = async (params = {}) => {
  const response = await api.get('/complaints', { params });
  return response.data;
};

export const createComplaint = async (payload) => {
  const response = await api.post('/complaints', payload);
  return response.data;
};

export const updateComplaint = async (id, payload) => {
  const response = await api.put(`/complaints/${id}`, payload);
  return response.data;
};

export const deleteComplaint = async (id) => {
  const response = await api.delete(`/complaints/${id}`);
  return response.data;
};
