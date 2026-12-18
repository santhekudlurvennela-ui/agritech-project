import api from './api';

export const getLands = async (params = {}) => {
  const response = await api.get('/lands', { params });
  return response.data;
};

export const getMyLands = async (params = {}) => {
  const response = await api.get('/lands/my', { params });
  return response.data;
};

export const getLandById = async (id) => {
  const response = await api.get(`/lands/${id}`);
  return response.data;
};

export const createLand = async (formData) => {
  const response = await api.post('/lands', formData);
  return response.data;
};

export const updateLand = async (id, formData) => {
  const response = await api.put(`/lands/${id}`, formData);
  return response.data;
};

export const deleteLand = async (id) => {
  const response = await api.delete(`/lands/${id}`);
  return response.data;
};
