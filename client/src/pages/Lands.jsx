import React, { useEffect, useState, useCallback } from 'react';
import { MapPin, Droplets, Layers, FileSignature, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getLands, deleteLand } from '../services/landService';
import { createLeaseRequest } from '../services/leaseService';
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

const SOIL_TYPES = [
  { value: 'Alluvial', label: 'Alluvial' },
  { value: 'Black', label: 'Black' },
  { value: 'Red', label: 'Red' },
  { value: 'Laterite', label: 'Laterite' },
  { value: 'Sandy', label: 'Sandy' },
  { value: 'Loamy', label: 'Loamy' },
  { value: 'Other', label: 'Other' }
];

const Lands = () => {
  const { user } = useAuth();
  const [lands, setLands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [search, setSearch] = useState('');
  const [soilType, setSoilType] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [leaseLand, setLeaseLand] = useState(null);
  const [leaseForm, setLeaseForm] = useState({
    durationMonths: 12,
    offeredPricePerMonth: '',
    intendedCrop: '',
    startDate: '',
    message: ''
  });
  const [submittingLease, setSubmittingLease] = useState(false);
  const [leaseError, setLeaseError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchLands = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = { page, limit: 9 };
      if (search) params.search = search;
      if (soilType) params.soilType = soilType;
      if (availableOnly) params.availableOnly = 'true';

      const res = await getLands(params);
      setLands(res.data?.items || []);
      setTotalPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load agricultural lands.');
    } finally {
      setLoading(false);
    }
  }, [page, search, soilType, availableOnly]);

  useEffect(() => {
    fetchLands();
  }, [fetchLands]);

  const openLeaseModal = (land) => {
    setLeaseLand(land);
    setLeaseError('');
    setLeaseForm({
      durationMonths: 12,
      offeredPricePerMonth: land.leasePricePerMonth,
      intendedCrop: '',
      startDate: '',
      message: ''
    });
  };

  const handleLeaseSubmit = async (e) => {
    e.preventDefault();
    if (!leaseLand) return;
    setSubmittingLease(true);
    setLeaseError('');
    try {
      await createLeaseRequest({
        landId: leaseLand._id,
        durationMonths: Number(leaseForm.durationMonths),
        offeredPricePerMonth: Number(leaseForm.offeredPricePerMonth),
        intendedCrop: leaseForm.intendedCrop,
        startDate: leaseForm.startDate,
        message: leaseForm.message
      });
      setLeaseLand(null);
      setSuccessMsg(`Lease request submitted for "${leaseLand.title}". Track it under Lease Requests.`);
    } catch (err) {
      setLeaseError(err.response?.data?.message || 'Failed to submit lease request.');
    } finally {
      setSubmittingLease(false);
    }
  };

  const handleAdminDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteLand(deleteTarget._id);
      setDeleteTarget(null);
      setSuccessMsg('Land listing deleted.');
      fetchLands();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete land listing.');
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            Agricultural Land Leasing
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Explore fertile farmland available for rent or seasonal cultivation leases.
          </p>
        </div>

        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm px-4 py-3 rounded-lg flex justify-between">
            <span>{successMsg}</span>
            <button onClick={() => setSuccessMsg('')} className="text-xs underline">Dismiss</button>
          </div>
        )}

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <Card>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
            <div className="md:col-span-2">
              <SearchBar
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by land title, district, or description..."
              />
            </div>
            <Select
              value={soilType}
              onChange={(e) => {
                setSoilType(e.target.value);
                setPage(1);
              }}
              options={SOIL_TYPES}
              placeholder="All Soil Types"
            />
            <label className="inline-flex items-center space-x-2 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => {
                  setAvailableOnly(e.target.checked);
                  setPage(1);
                }}
                className="rounded border-slate-700 bg-slate-800 text-indigo-600"
              />
              <span>Available Only</span>
            </label>
          </div>
        </Card>

        {loading ? (
          <div className="py-16">
            <Loader size="lg" />
          </div>
        ) : lands.length === 0 ? (
          <EmptyState
            title="No land listings found"
            description="Adjust your search or soil filter to explore available agricultural lands."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {lands.map((land) => (
                <Card key={land._id} className="flex flex-col justify-between">
                  <div>
                    {land.image ? (
                      <img
                        src={resolveMediaUrl(land.image)}
                        alt={land.title}
                        className="w-full h-44 object-cover rounded-lg mb-4 border border-slate-800"
                      />
                    ) : (
                      <div className="w-full h-36 rounded-lg mb-4 bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-800 flex flex-col items-center justify-center text-slate-500">
                        <MapPin size={30} className="text-indigo-400/70 mb-1" />
                        <span className="text-xs uppercase tracking-wider">{land.areaInAcres} Acres</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 mb-2">
                      <Badge variant={land.isAvailable ? 'success' : 'danger'}>
                        {land.isAvailable ? 'Available' : 'Leased / Unavailable'}
                      </Badge>
                      <Badge variant="primary">{land.soilType} Soil</Badge>
                    </div>

                    <h3 className="text-lg font-bold text-slate-100">{land.title}</h3>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">{land.description}</p>

                    <div className="mt-4 space-y-1.5 text-xs text-slate-300">
                      <p className="flex items-center gap-1.5">
                        <MapPin size={13} className="text-indigo-400" />
                        <span>{land.location}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Layers size={13} className="text-emerald-400" />
                        <span>Area: <strong>{land.areaInAcres} Acres</strong></span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Droplets size={13} className="text-sky-400" />
                        <span>Water: {land.waterSource || 'Borewell'}</span>
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-baseline justify-between">
                      <div>
                        <span className="text-xl font-extrabold text-emerald-400">
                          ₹{land.leasePricePerMonth}
                        </span>
                        <span className="text-xs text-slate-400"> / month</span>
                      </div>
                      <span className="text-xs text-slate-400">Owner: {land.landowner?.name}</span>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2">
                    {['user', 'farmer'].includes(user?.role) &&
                      land.landowner?._id !== user?._id &&
                      land.isAvailable && (
                        <Button
                          size="sm"
                          className="flex-1 flex items-center justify-center gap-1.5"
                          onClick={() => openLeaseModal(land)}
                        >
                          <FileSignature size={14} />
                          <span>Request Lease</span>
                        </Button>
                      )}
                    {land.landowner?._id === user?._id && (
                      <Badge variant="info" className="w-full justify-center py-1.5">
                        Your Land Listing
                      </Badge>
                    )}
                    {user?.role === 'admin' && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setDeleteTarget(land)}
                        className="flex items-center gap-1"
                      >
                        <Trash2 size={14} />
                        <span>Remove</span>
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>

            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}

        {/* Lease Request Modal */}
        <Modal
          isOpen={Boolean(leaseLand)}
          onClose={() => setLeaseLand(null)}
          title={leaseLand ? `Request Lease: ${leaseLand.title}` : 'Request Land Lease'}
        >
          {leaseLand && (
            <form onSubmit={handleLeaseSubmit} className="space-y-4">
              {leaseError && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-3 py-2 rounded-lg">
                  {leaseError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Duration (Months)"
                  type="number"
                  min={1}
                  value={leaseForm.durationMonths}
                  onChange={(e) => setLeaseForm({ ...leaseForm, durationMonths: e.target.value })}
                  required
                />
                <Input
                  label="Offered Price / Month (₹)"
                  type="number"
                  min={0}
                  value={leaseForm.offeredPricePerMonth}
                  onChange={(e) => setLeaseForm({ ...leaseForm, offeredPricePerMonth: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Intended Crop"
                  value={leaseForm.intendedCrop}
                  onChange={(e) => setLeaseForm({ ...leaseForm, intendedCrop: e.target.value })}
                  placeholder="Sugarcane, Wheat, Vegetables..."
                  required
                />
                <Input
                  label="Preferred Start Date"
                  type="date"
                  value={leaseForm.startDate}
                  onChange={(e) => setLeaseForm({ ...leaseForm, startDate: e.target.value })}
                  required
                />
              </div>

              <Textarea
                label="Message to Landowner"
                value={leaseForm.message}
                onChange={(e) => setLeaseForm({ ...leaseForm, message: e.target.value })}
                rows={3}
                placeholder="Share your farming experience and cultivation plan..."
              />

              <div className="flex justify-end gap-3 pt-2">
                <Button variant="outline" onClick={() => setLeaseLand(null)}>Cancel</Button>
                <Button type="submit" disabled={submittingLease}>
                  {submittingLease ? 'Submitting...' : 'Submit Lease Request'}
                </Button>
              </div>
            </form>
          )}
        </Modal>

        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          title="Remove Land Listing?"
          message={`Delete "${deleteTarget?.title}"?`}
          confirmText="Remove"
          onConfirm={handleAdminDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </DashboardLayout>
  );
};

export default Lands;
