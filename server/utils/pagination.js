// Parse page and limit query parameters safely
export const getPaginationParams = (query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

// Format standard paginated response payload
export const buildPaginatedResponse = (items, total, page, limit) => ({
  items,
  total,
  page,
  pages: Math.max(1, Math.ceil(total / limit))
});
