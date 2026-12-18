import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Edit2, Trash2, CheckCircle2, XCircle } from 'lucide-react';
import { getMyLands, createLand, updateLand, deleteLand } from '../services/landService';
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

const SOIL_TYPES = [
  { value: 'Alluvial', label: 'Alluvial' },
  { value: 'Black', label: 'Black' },
  { value: 'Red', label: 'Red' },
  { value: 'Laterite', label: 'Laterite' },
  { value: 'Sandy', label: 'Sandy' },
  { value: 'Loamy', label: 'Loamy' },
  { value: 'Other', label: 'Other' }
];

const INITIAL_FORM = {
  title: '',
  description: '',
  location: '',
  areaInAcres: '',
  leasePricePerMonth: '',
  soilType: 'Loamy',
  waterSource: 'Borewell',
  isAvailable: true,
  imageFile: null
};

const LandownerLands = () => {
  const [lands, setLands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLand, setEditingLand] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchLands = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await getMyLands({ page, limit: 8, search: search || undefined });
      setLands(res.data?.items || []);
      setTotalPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your land listings.');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchLands();
  }, [fetchLands]);

  const openCreateModal = () => {
    setEditingLand(null);
    setFormData(INITIAL_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (land) => {
    setEditingLand(land);
    setFormData({
      title: land.title || '',
      description: land.description || '',
      location: land.location || '',
      areaInAcres: land.areaInAcres ?? '',
      leasePricePerMonth: land.leasePricePerMonth ?? '',
      soilType: land.soilType || 'Loamy',
      waterSource: land.waterSource || 'Borewell',
      isAvailable: land.isAvailable,
      imageFile: null
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const fd = new FormData();
      fd.append('title', formData.title);
      fd.append('description', formData.description);
      fd.append('location', formData.location);
      fd.append('areaInAcres', formData.areaInAcres);
      fd.append('leasePricePerMonth', formData.leasePricePerMonth);
      fd.append('soilType', formData.soilType);
      fd.append('waterSource', formData.waterSource);
      fd.append('isAvailable', String(formData.isAvailable));
      if (formData.imageFile) {
        fd.append('image', formData.imageFile);
      }

      if (editingLand) {
        await updateLand(editingLand._id, fd);
      } else {
        await createLand(fd);
      }
      setModalOpen(false);
      fetchLands();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save land listing.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (land) => {
    try {
      await updateLand(land._id, { isAvailable: !land.isAvailable });
      fetchLands();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update land availability.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteLand(deleteTarget._id);
      setDeleteTarget(null);
      fetchLands();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete land listing.');
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              My Land Listings
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Publish agricultural plots for rent or lease and manage availability.
            </p>
          </div>
          <Button onClick={openCreateModal} className="flex items-center space-x-2">
            <Plus size={16} />
            <span>Add Land Listing</span>
          </Button>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <Card>
          <SearchBar
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search your land listings..."
          />
        </Card>

        {loading ? (
          <div className="py-16">
            <Loader size="lg" />
          </div>
        ) : lands.length === 0 ? (
          <EmptyState
            title="No land listings yet"
            description="Add an agricultural plot so farmers can discover and request a lease."
            actionText="Add Land Listing"
            onAction={openCreateModal}
          />
        ) : (
          <Card>
            <Table
              headers={['Land Plot', 'Location', 'Area & Soil', 'Lease Rate', 'Status', 'Actions']}
              data={lands}
              renderRow={(land) => (
                <tr key={land._id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      {land.image && (
                        <img
                          src={resolveMediaUrl(land.image)}
                          alt={land.title}
                          className="h-10 w-10 rounded-lg object-cover border border-slate-700"
                        />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-slate-100">{land.title}</p>
                        <p className="text-xs text-slate-400 truncate max-w-[200px]">{land.waterSource}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-300">{land.location}</td>
                  <td className="px-6 py-4 text-sm text-slate-200">
                    <p className="font-semibold">{land.areaInAcres} Acres</p>
                    <p className="text-xs text-slate-400">{land.soilType} Soil</p>
                  </td>
                  <td className="px-6 py-4 text-sm font-bold text-emerald-400">
                    ₹{land.leasePricePerMonth}/mo
                  </td>
                  <td className="px-6 py-4">
                    <button type="button" onClick={() => handleToggleAvailability(land)}>
                      {land.isAvailable ? (
                        <Badge variant="success"><CheckCircle2 size={12} className="mr-1" /> Available</Badge>
                      ) : (
                        <Badge variant="danger"><XCircle size={12} className="mr-1" /> Unavailable</Badge>
                      )}
                    </button>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <Button variant="outline" size="sm" onClick={() => openEditModal(land)}>
                        <Edit2 size={14} />
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => setDeleteTarget(land)}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </td>
                </tr>
              )}
            />
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} className="mt-4" />
          </Card>
        )}

        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editingLand ? 'Edit Land Listing' : 'Add Land Listing'}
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
                label="Listing Title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="6-Acre Irrigated Black Soil Farm"
                required
              />
              <Input
                label="Location"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="Satara, Maharashtra"
                required
              />
            </div>

            <Textarea
              label="Description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Area (Acres)"
                type="number"
                min="0.1"
                step="0.1"
                value={formData.areaInAcres}
                onChange={(e) => setFormData({ ...formData, areaInAcres: e.target.value })}
                required
              />
              <Input
                label="Lease Price / Month (₹)"
                type="number"
                min={0}
                value={formData.leasePricePerMonth}
                onChange={(e) => setFormData({ ...formData, leasePricePerMonth: e.target.value })}
                required
              />
              <Select
                label="Soil Type"
                value={formData.soilType}
                onChange={(e) => setFormData({ ...formData, soilType: e.target.value })}
                options={SOIL_TYPES}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Water Source"
                value={formData.waterSource}
                onChange={(e) => setFormData({ ...formData, waterSource: e.target.value })}
                placeholder="Canal + Borewell"
              />
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Land Photo (Optional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFormData({ ...formData, imageFile: e.target.files?.[0] || null })}
                  className="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-700 file:text-slate-100 hover:file:bg-slate-600"
                />
              </div>
            </div>

            <label className="inline-flex items-center space-x-2 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isAvailable}
                onChange={(e) => setFormData({ ...formData, isAvailable: e.target.checked })}
                className="rounded border-slate-700 bg-slate-800 text-indigo-600"
              />
              <span>Available for lease applications</span>
            </label>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingLand ? 'Update Listing' : 'Publish Land'}
              </Button>
            </div>
          </form>
        </Modal>

        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          title="Delete Land Listing?"
          message={`Delete "${deleteTarget?.title}" permanently?`}
          confirmText="Delete"
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </DashboardLayout>
  );
};

export default LandownerLands;
