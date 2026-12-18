import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ShoppingCart, Tag, Leaf, MapPin, User as UserIcon, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getProducts, deleteProduct } from '../services/productService';
import { createOrder } from '../services/orderService';
import { resolveMediaUrl } from '../utils/mediaUrl';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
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

const CATEGORIES = [
  { value: 'Vegetables', label: 'Vegetables' },
  { value: 'Fruits', label: 'Fruits' },
  { value: 'Grains', label: 'Grains' },
  { value: 'Dairy', label: 'Dairy' },
  { value: 'Seeds', label: 'Seeds' },
  { value: 'Fertilizers', label: 'Fertilizers' },
  { value: 'Equipment', label: 'Equipment' },
  { value: 'Other', label: 'Other' }
];

const DEAL_FILTERS = [
  { value: 'any_deal', label: 'All Deals (Daily & Weekly)' },
  { value: 'daily', label: 'Daily Deals' },
  { value: 'weekly', label: 'Weekly Deals' }
];

const Marketplace = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [dealType, setDealType] = useState(searchParams.get('dealType') || '');
  const [surplusOnly, setSurplusOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Order Modal state
  const [orderProduct, setOrderProduct] = useState(null);
  const [orderForm, setOrderForm] = useState({
    quantity: 1,
    shippingAddress: '',
    contactPhone: '',
    notes: ''
  });
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');

  // Farmer Details Modal
  const [selectedFarmer, setSelectedFarmer] = useState(null);

  // Admin Delete Confirm
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = { page, limit: 9 };
      if (search) params.search = search;
      if (category) params.category = category;
      if (dealType) params.dealType = dealType;
      if (surplusOnly) params.isSurplus = 'true';

      const res = await getProducts(params);
      setProducts(res.data?.items || []);
      setTotalPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load marketplace products.');
    } finally {
      setLoading(false);
    }
  }, [page, search, category, dealType, surplusOnly]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const openOrderModal = (product) => {
    setOrderProduct(product);
    setOrderError('');
    setOrderForm({
      quantity: 1,
      shippingAddress: user?.address || '',
      contactPhone: user?.phone || '',
      notes: ''
    });
  };

  const getDiscountedPrice = (product) => {
    if (product.dealType !== 'none' && product.discountPercent > 0) {
      return Number((product.price * (1 - product.discountPercent / 100)).toFixed(2));
    }
    return product.price;
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!orderProduct) return;
    setOrderError('');
    setPlacingOrder(true);
    try {
      await createOrder({
        productId: orderProduct._id,
        quantity: Number(orderForm.quantity),
        shippingAddress: orderForm.shippingAddress,
        contactPhone: orderForm.contactPhone,
        notes: orderForm.notes
      });
      setOrderProduct(null);
      setSuccessMsg(`Order placed for ${orderProduct.name}! Visit My Orders to track or pay.`);
      fetchProducts();
    } catch (err) {
      setOrderError(err.response?.data?.message || 'Failed to place order.');
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleAdminDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProduct(deleteTarget._id);
      setDeleteTarget(null);
      setSuccessMsg('Product removed from marketplace.');
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete product.');
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            Digital Agricultural Marketplace
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Buy fresh produce directly from farmers, explore daily &amp; weekly deals, and support surplus rescue.
          </p>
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

        {/* Filter Bar */}
        <Card>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="md:col-span-2">
              <SearchBar
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search produce, location, or description..."
              />
            </div>
            <Select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              options={CATEGORIES}
              placeholder="All Categories"
            />
            <Select
              value={dealType}
              onChange={(e) => {
                setDealType(e.target.value);
                setPage(1);
              }}
              options={DEAL_FILTERS}
              placeholder="All Offers"
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
            <label className="inline-flex items-center space-x-2 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={surplusOnly}
                onChange={(e) => {
                  setSurplusOnly(e.target.checked);
                  setPage(1);
                }}
                className="rounded border-slate-700 bg-slate-800 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Show Surplus Produce Only (Zero-Waste Deals)</span>
            </label>
            {(search || category || dealType || surplusOnly) && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setCategory('');
                  setDealType('');
                  setSurplusOnly(false);
                  setPage(1);
                }}
              >
                Reset Filters
              </Button>
            )}
          </div>
        </Card>

        {loading ? (
          <div className="py-16">
            <Loader size="lg" />
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            title="No agricultural products match your filters"
            description="Try clearing your search or category filters to view more farm listings."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => {
                const finalPrice = getDiscountedPrice(product);
                const hasDeal = product.dealType !== 'none' && product.discountPercent > 0;
                const isOwnProduct = product.farmer?._id === user?._id;
                const canOrder = ['user', 'farmer'].includes(user?.role) && !isOwnProduct && product.isAvailable && product.quantity > 0;

                return (
                  <Card key={product._id} className="flex flex-col justify-between">
                    <div>
                      {product.image ? (
                        <img
                          src={resolveMediaUrl(product.image)}
                          alt={product.name}
                          className="w-full h-44 object-cover rounded-lg mb-4 border border-slate-800"
                        />
                      ) : (
                        <div className="w-full h-36 rounded-lg mb-4 bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-800 flex flex-col items-center justify-center text-slate-500">
                          <Leaf size={30} className="text-emerald-500/70 mb-1" />
                          <span className="text-xs uppercase tracking-wider">{product.category}</span>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1.5 mb-2">
                        <Badge variant="primary">{product.category}</Badge>
                        {hasDeal && (
                          <Badge variant="warning">
                            <Tag size={11} className="mr-1" />
                            {product.dealType.toUpperCase()} -{product.discountPercent}%
                          </Badge>
                        )}
                        {product.isSurplus && <Badge variant="success">Surplus Produce</Badge>}
                        {!product.isAvailable || product.quantity === 0 ? (
                          <Badge variant="danger">Out of Stock</Badge>
                        ) : null}
                      </div>

                      <h3 className="text-lg font-bold text-slate-100">{product.name}</h3>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">{product.description}</p>

                      {product.isSurplus && product.surplusNote && (
                        <p className="text-xs text-emerald-400 mt-2 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1.5 rounded-md">
                          {product.surplusNote}
                        </p>
                      )}

                      <div className="mt-4 flex items-baseline justify-between">
                        <div>
                          <span className="text-xl font-extrabold text-emerald-400">
                            ₹{finalPrice}
                          </span>
                          <span className="text-xs text-slate-400"> / {product.unit}</span>
                          {hasDeal && (
                            <span className="text-xs text-slate-500 line-through ml-2">
                              ₹{product.price}
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-semibold text-slate-300">
                          Stock: {product.quantity} {product.unit}
                        </span>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                        <button
                          type="button"
                          onClick={() => setSelectedFarmer(product.farmer)}
                          className="inline-flex items-center gap-1 text-indigo-400 hover:underline font-medium"
                        >
                          <UserIcon size={13} />
                          <span>{product.farmer?.farmName || product.farmer?.name || 'Farmer'}</span>
                        </button>
                        {product.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={12} />
                            {product.location}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex gap-2">
                      {canOrder && (
                        <Button
                          className="flex-1 flex items-center justify-center gap-1.5"
                          size="sm"
                          onClick={() => openOrderModal(product)}
                        >
                          <ShoppingCart size={15} />
                          <span>Order Now</span>
                        </Button>
                      )}
                      {isOwnProduct && (
                        <Badge variant="info" className="w-full justify-center py-1.5">
                          Your Listing
                        </Badge>
                      )}
                      {user?.role === 'admin' && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setDeleteTarget(product)}
                          className="flex items-center gap-1"
                        >
                          <Trash2 size={14} />
                          <span>Remove</span>
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>

            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}

        {/* Place Order Modal */}
        <Modal
          isOpen={Boolean(orderProduct)}
          onClose={() => setOrderProduct(null)}
          title={orderProduct ? `Order ${orderProduct.name}` : 'Place Order'}
        >
          {orderProduct && (
            <form onSubmit={handlePlaceOrder} className="space-y-4">
              {orderError && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-3 py-2 rounded-lg">
                  {orderError}
                </div>
              )}

              <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 text-sm flex justify-between">
                <span className="text-slate-300">
                  Price per {orderProduct.unit}: <strong>₹{getDiscountedPrice(orderProduct)}</strong>
                </span>
                <span className="text-slate-400">
                  Available: {orderProduct.quantity} {orderProduct.unit}
                </span>
              </div>

              <Input
                label={`Quantity (${orderProduct.unit})`}
                type="number"
                min={1}
                max={orderProduct.quantity}
                value={orderForm.quantity}
                onChange={(e) => setOrderForm({ ...orderForm, quantity: e.target.value })}
                required
              />

              <Input
                label="Delivery Address"
                value={orderForm.shippingAddress}
                onChange={(e) => setOrderForm({ ...orderForm, shippingAddress: e.target.value })}
                placeholder="House/Shop No, Street, City"
                required
              />

              <Input
                label="Contact Phone"
                value={orderForm.contactPhone}
                onChange={(e) => setOrderForm({ ...orderForm, contactPhone: e.target.value })}
                placeholder="+91-9876543210"
                required
              />

              <Textarea
                label="Order Notes (Optional)"
                value={orderForm.notes}
                onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
                rows={2}
                placeholder="Packaging or delivery instructions..."
              />

              <div className="p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex justify-between items-center">
                <span className="text-sm text-slate-300">Estimated Total</span>
                <span className="text-lg font-extrabold text-indigo-300">
                  ₹{(getDiscountedPrice(orderProduct) * Number(orderForm.quantity || 0)).toFixed(2)}
                </span>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button variant="outline" onClick={() => setOrderProduct(null)}>Cancel</Button>
                <Button type="submit" disabled={placingOrder}>
                  {placingOrder ? 'Placing Order...' : 'Confirm Order'}
                </Button>
              </div>
            </form>
          )}
        </Modal>

        {/* Farmer Profile Modal */}
        <Modal
          isOpen={Boolean(selectedFarmer)}
          onClose={() => setSelectedFarmer(null)}
          title={selectedFarmer?.farmName || selectedFarmer?.name || 'Farmer Details'}
        >
          {selectedFarmer && (
            <div className="space-y-3 text-sm">
              <p><span className="text-slate-400">Farmer Name:</span> <strong className="text-slate-100">{selectedFarmer.name}</strong></p>
              <p><span className="text-slate-400">Farm Name:</span> <strong className="text-slate-100">{selectedFarmer.farmName || 'Independent Grower'}</strong></p>
              <p><span className="text-slate-400">Location:</span> {selectedFarmer.farmLocation || 'Not specified'}</p>
              <p><span className="text-slate-400">Specialization:</span> {selectedFarmer.specialization || 'Mixed Produce'}</p>
              <p><span className="text-slate-400">Contact Email:</span> {selectedFarmer.email}</p>
              <p><span className="text-slate-400">Phone:</span> {selectedFarmer.phone || 'Not provided'}</p>
            </div>
          )}
        </Modal>

        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          title="Remove Product Listing?"
          message={`Remove "${deleteTarget?.name}" from the marketplace?`}
          confirmText="Remove"
          onConfirm={handleAdminDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </DashboardLayout>
  );
};

export default Marketplace;
