import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Package,
  TrendingUp,
  IndianRupee,
  ShoppingCart,
  Boxes,
  Calendar
} from 'lucide-react';
import {
  getMyProducts,
  createProduct,
  updateProduct,
  deleteProduct
} from '../services/productService';
import { resolveMediaUrl } from '../utils/mediaUrl';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Input from '../components/Input';
import Select from '../components/Select';
import Textarea from '../components/Textarea';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { StockComparisonBars, VerticalBarChart } from '../components/AnalyticsCharts';

const CATEGORIES = [
  { value: 'Vegetables', label: 'Vegetables' },
  { value: 'Fruits', label: 'Fruits' },
  { value: 'Grains', label: 'Grains' },
  { value: 'Pulses', label: 'Pulses' },
  { value: 'Dairy', label: 'Dairy' },
  { value: 'Seeds', label: 'Seeds' },
  { value: 'Fertilizers', label: 'Fertilizers' },
  { value: 'Equipment', label: 'Equipment' },
  { value: 'Other', label: 'Other' }
];

const AVAILABILITY_FILTERS = [
  { value: 'available', label: 'Available' },
  { value: 'out_of_stock', label: 'Out of Stock' }
];

const DEAL_TYPES = [
  { value: 'none', label: 'Regular Price (No Deal)' },
  { value: 'daily', label: 'Daily Deal' },
  { value: 'weekly', label: 'Weekly Deal' }
];

const UNIT_OPTIONS = [
  { value: 'kg', label: 'kg' },
  { value: 'quintal', label: 'quintal (100 kg)' },
  { value: 'tonne', label: 'tonne' },
  { value: 'liter', label: 'liter' },
  { value: 'bag', label: 'bag' },
  { value: 'piece', label: 'piece' }
];

const INITIAL_FORM = {
  name: '',
  description: '',
  category: 'Vegetables',
  price: '',
  unit: 'kg',
  quantity: '',
  harvestDate: '',
  isAvailable: true,
  dealType: 'none',
  discountPercent: 0,
  isSurplus: false,
  surplusNote: '',
  location: '',
  imageFile: null
};

const FarmerProducts = () => {
  const [products, setProducts] = useState([]);
  const [allProductSales, setAllProductSales] = useState([]);
  const [summary, setSummary] = useState({
    totalProducts: 0,
    totalStock: 0,
    totalSold: 0,
    totalRemaining: 0,
    totalRevenue: 0,
    totalOrders: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [imagePreview, setImagePreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = {
        page,
        limit: 8,
        search: search || undefined,
        category: categoryFilter || undefined,
        availability: availabilityFilter || undefined
      };
      const res = await getMyProducts(params);
      setProducts(res.data?.items || []);
      setTotalPages(res.data?.pages || 1);
      if (res.data?.summary) setSummary(res.data.summary);
      setAllProductSales(res.data?.allProductSales || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your products.');
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryFilter, availabilityFilter]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormData(INITIAL_FORM);
    setImagePreview('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name || '',
      description: product.description || '',
      category: product.category || 'Vegetables',
      price: product.price ?? '',
      unit: product.unit || 'kg',
      quantity: product.quantity ?? '',
      harvestDate: product.harvestDate ? new Date(product.harvestDate).toISOString().split('T')[0] : '',
      isAvailable: product.isAvailable && product.quantity > 0,
      dealType: product.dealType || 'none',
      discountPercent: product.discountPercent ?? 0,
      isSurplus: Boolean(product.isSurplus),
      surplusNote: product.surplusNote || '',
      location: product.location || '',
      imageFile: null
    });
    setImagePreview(product.image ? resolveMediaUrl(product.image) : '');
    setFormError('');
    setModalOpen(true);
  };

  const handleImageChange = (file) => {
    setFormData((prev) => ({ ...prev, imageFile: file || null }));
    if (file) {
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');

    try {
      const fd = new FormData();
      fd.append('name', formData.name);
      fd.append('description', formData.description);
      fd.append('category', formData.category);
      fd.append('price', formData.price);
      fd.append('unit', formData.unit);
      fd.append('quantity', formData.quantity);
      if (formData.harvestDate) fd.append('harvestDate', formData.harvestDate);
      fd.append('isAvailable', String(formData.isAvailable));
      fd.append('dealType', formData.dealType);
      fd.append('discountPercent', formData.dealType === 'none' ? '0' : String(formData.discountPercent || 0));
      fd.append('isSurplus', String(formData.isSurplus));
      fd.append('surplusNote', formData.surplusNote);
      fd.append('location', formData.location);
      if (formData.imageFile) {
        fd.append('image', formData.imageFile);
      }

      if (editingProduct) {
        await updateProduct(editingProduct._id, fd);
        setSuccessMsg(`Updated "${formData.name}" successfully.`);
      } else {
        await createProduct(fd);
        setSuccessMsg(`Added "${formData.name}" to your inventory.`);
      }

      setModalOpen(false);
      fetchProducts();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (product) => {
    try {
      await updateProduct(product._id, { isAvailable: !product.isAvailable });
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update availability.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProduct(deleteTarget._id);
      setSuccessMsg(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete product.');
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              My Agricultural Products
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Manage harvest inventory, pricing, availability, and real-time product sales statistics.
            </p>
          </div>
          <Button onClick={openCreateModal} className="flex items-center space-x-2">
            <Plus size={16} />
            <span>Add Product</span>
          </Button>
        </div>

        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm px-4 py-3 rounded-lg flex justify-between items-center">
            <span>{successMsg}</span>
            <button onClick={() => setSuccessMsg('')} className="text-xs underline">Dismiss</button>
          </div>
        )}

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {/* Inventory & Sales Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Total Stock</p>
                <p className="text-2xl font-extrabold text-slate-100 mt-1">{summary.totalStock}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Initial inventory added</p>
              </div>
              <Boxes className="text-indigo-400" size={22} />
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Sold Quantity</p>
                <p className="text-2xl font-extrabold text-emerald-400 mt-1">{summary.totalSold}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Confirmed orders</p>
              </div>
              <TrendingUp className="text-emerald-400" size={22} />
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Remaining Stock</p>
                <p className="text-2xl font-extrabold text-sky-400 mt-1">{summary.totalRemaining}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Total − Sold</p>
              </div>
              <Package className="text-sky-400" size={22} />
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Total Revenue</p>
                <p className="text-2xl font-extrabold text-emerald-400 mt-1">₹{summary.totalRevenue}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Completed sales</p>
              </div>
              <IndianRupee className="text-emerald-400" size={22} />
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Orders Received</p>
                <p className="text-2xl font-extrabold text-violet-400 mt-1">{summary.totalOrders}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Across {summary.totalProducts} products</p>
              </div>
              <ShoppingCart className="text-violet-400" size={22} />
            </div>
          </Card>
        </div>

        {/* Search & Filters */}
        <Card>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="md:col-span-2">
              <SearchBar
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by product name, description, or location..."
              />
            </div>
            <Select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              options={CATEGORIES}
              placeholder="All Categories"
            />
            <Select
              value={availabilityFilter}
              onChange={(e) => {
                setAvailabilityFilter(e.target.value);
                setPage(1);
              }}
              options={AVAILABILITY_FILTERS}
              placeholder="All Statuses"
            />
          </div>
        </Card>

        {loading ? (
          <div className="py-16">
            <Loader size="lg" />
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            title="No products listed yet"
            description="Add your first harvest to start selling directly on the AgriTech marketplace."
            actionText="Add Product"
            onAction={openCreateModal}
          />
        ) : (
          <>
            {/* Product Inventory Table */}
            <Card title="Product Inventory" subtitle="Edit details, pricing, harvest dates, or availability">
              <Table
                headers={['Product', 'Category & Location', 'Price & Stock', 'Harvest & Offers', 'Availability', 'Actions']}
                data={products}
                renderRow={(item) => {
                  const inStock = item.isAvailable && item.quantity > 0;
                  return (
                    <tr key={item._id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          {item.image ? (
                            <img
                              src={resolveMediaUrl(item.image)}
                              alt={item.name}
                              className="h-12 w-12 rounded-lg object-cover border border-slate-700"
                            />
                          ) : (
                            <div className="h-12 w-12 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-500">
                              <Package size={18} />
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-semibold text-slate-100">{item.name}</p>
                            <p className="text-xs text-slate-400 truncate max-w-[200px]">{item.description}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300 space-y-1">
                        <Badge variant="primary">{item.category}</Badge>
                        <p className="text-slate-400">{item.location || 'Farm location'}</p>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-200">
                        <p className="font-semibold">₹{item.price} / {item.unit}</p>
                        <p className="text-xs text-slate-400">
                          Remaining: {item.quantity} {item.unit}
                        </p>
                      </td>
                      <td className="px-6 py-4 text-xs space-y-1">
                        {item.harvestDate && (
                          <p className="text-slate-300 inline-flex items-center gap-1">
                            <Calendar size={12} className="text-indigo-400" />
                            {new Date(item.harvestDate).toLocaleDateString()}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-1">
                          {item.dealType !== 'none' && (
                            <Badge variant="warning">{item.dealType} (-{item.discountPercent}%)</Badge>
                          )}
                          {item.isSurplus && <Badge variant="success">Surplus</Badge>}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={() => handleToggleAvailability(item)}
                          className="inline-flex items-center gap-1 text-xs font-semibold"
                        >
                          {inStock ? (
                            <Badge variant="success">
                              <CheckCircle2 size={12} className="mr-1" /> Available
                            </Badge>
                          ) : (
                            <Badge variant="danger">
                              <XCircle size={12} className="mr-1" /> Out of Stock
                            </Badge>
                          )}
                        </button>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          <Button variant="outline" size="sm" onClick={() => openEditModal(item)}>
                            <Edit2 size={14} />
                          </Button>
                          <Button variant="danger" size="sm" onClick={() => setDeleteTarget(item)}>
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                }}
              />
              <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} className="mt-4" />
            </Card>

            {/* Product-wise Sales Summary & Visual Stock Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card
                title="Sold vs Remaining Stock"
                subtitle="Visual breakdown across all your farm products"
              >
                <StockComparisonBars products={allProductSales} />
              </Card>

              <Card
                title="Revenue by Product (₹)"
                subtitle="Completed sales revenue per product"
              >
                <VerticalBarChart
                  data={allProductSales.map((p) => ({ label: p.name, value: p.totalRevenue }))}
                  labelKey="label"
                  valueKey="value"
                  valuePrefix="₹"
                  barColor="from-emerald-500 to-teal-400"
                />
              </Card>
            </div>

            <Card
              title="Product-wise Sales Summary"
              subtitle="Calculated from actual orders (excluding cancelled and rejected orders)"
            >
              <Table
                headers={[
                  'Product',
                  'Total Stock',
                  'Sold Quantity',
                  'Remaining Stock',
                  'Current Price',
                  'Orders',
                  'Total Revenue'
                ]}
                data={allProductSales}
                renderRow={(row) => (
                  <tr key={row._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-3.5 text-sm font-semibold text-slate-100">{row.name}</td>
                    <td className="px-6 py-3.5 text-sm text-slate-300">
                      {row.totalStock} {row.unit}
                    </td>
                    <td className="px-6 py-3.5 text-sm font-semibold text-emerald-400">
                      {row.soldQuantity} {row.unit}
                    </td>
                    <td className="px-6 py-3.5 text-sm text-sky-400">
                      {row.remainingStock} {row.unit}
                    </td>
                    <td className="px-6 py-3.5 text-sm text-slate-200">
                      ₹{row.currentPrice}/{row.unit}
                    </td>
                    <td className="px-6 py-3.5 text-sm text-slate-300">{row.ordersCount}</td>
                    <td className="px-6 py-3.5 text-sm font-bold text-emerald-400">₹{row.totalRevenue}</td>
                  </tr>
                )}
              />
            </Card>
          </>
        )}

        {/* Create / Edit Modal */}
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editingProduct ? 'Edit Product' : 'Add Agricultural Product'}
          size="lg"
        >
          <form onSubmit={handleSave} className="space-y-4">
            {formError && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-3 py-2 rounded-lg">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Product Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Organic Vine Tomatoes"
                required
              />
              <Select
                label="Product Category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                options={CATEGORIES}
                required
              />
            </div>

            <Textarea
              label="Product Description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Price Per Unit (₹)"
                type="number"
                min={0}
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                required
              />
              <Select
                label="Unit"
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                options={UNIT_OPTIONS}
                required
              />
              <Input
                label="Available Quantity"
                type="number"
                min={0}
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Harvest Date"
                type="date"
                value={formData.harvestDate}
                onChange={(e) => setFormData({ ...formData, harvestDate: e.target.value })}
              />
              <Input
                label="Farm / Pickup Location"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="Nashik, Maharashtra"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Promotional Deal"
                value={formData.dealType}
                onChange={(e) => setFormData({ ...formData, dealType: e.target.value })}
                options={DEAL_TYPES}
              />
              {formData.dealType !== 'none' && (
                <Input
                  label="Discount (%)"
                  type="number"
                  min={1}
                  max={90}
                  value={formData.discountPercent}
                  onChange={(e) => setFormData({ ...formData, discountPercent: e.target.value })}
                />
              )}
            </div>

            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 space-y-3">
              <div className="flex flex-wrap gap-6">
                <label className="inline-flex items-center space-x-2 text-sm text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isAvailable}
                    onChange={(e) => setFormData({ ...formData, isAvailable: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-800 text-indigo-600"
                  />
                  <span>Product Availability Status: Available</span>
                </label>
                <label className="inline-flex items-center space-x-2 text-sm text-emerald-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isSurplus}
                    onChange={(e) => setFormData({ ...formData, isSurplus: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-800 text-emerald-600"
                  />
                  <span>Mark as Surplus Produce</span>
                </label>
              </div>
              {formData.isSurplus && (
                <Input
                  label="Surplus Produce Note"
                  value={formData.surplusNote}
                  onChange={(e) => setFormData({ ...formData, surplusNote: e.target.value })}
                  placeholder="Reason for surplus / bulk clearance offer"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Product Image Upload
              </label>
              <div className="flex items-center gap-4">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageChange(e.target.files?.[0])}
                  className="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-700 file:text-slate-100 hover:file:bg-slate-600"
                />
                {imagePreview && (
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="h-12 w-12 rounded-lg object-cover border border-slate-700 shrink-0"
                  />
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingProduct ? 'Update Product' : 'Create Product'}
              </Button>
            </div>
          </form>
        </Modal>

        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          title="Delete Product?"
          message={`Are you sure you want to delete "${deleteTarget?.name}"? This cannot be undone.`}
          confirmText="Delete"
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </DashboardLayout>
  );
};

export default FarmerProducts;
