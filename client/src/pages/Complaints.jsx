import React, { useEffect, useState, useCallback } from 'react';
import { Plus, MessageSquare, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getComplaints, createComplaint, updateComplaint, deleteComplaint } from '../services/complaintService';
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

const CATEGORIES = [
  { value: 'Product Quality', label: 'Product Quality' },
  { value: 'Order Issue', label: 'Order Issue' },
  { value: 'Land Listing', label: 'Land Listing' },
  { value: 'Payment', label: 'Payment' },
  { value: 'Platform Feedback', label: 'Platform Feedback' },
  { value: 'Other', label: 'Other' }
];

const STATUS_OPTIONS = [
  { value: 'Open', label: 'Open' },
  { value: 'In Review', label: 'In Review' },
  { value: 'Resolved', label: 'Resolved' }
];

const STATUS_BADGE = {
  Open: 'danger',
  'In Review': 'warning',
  Resolved: 'success'
};

const Complaints = () => {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [formData, setFormData] = useState({ subject: '', category: 'Platform Feedback', description: '' });
  const [saving, setSaving] = useState(false);

  // Admin Review modal
  const [reviewItem, setReviewItem] = useState(null);
  const [reviewForm, setReviewForm] = useState({ status: 'In Review', adminResponse: '' });

  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchComplaints = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = { page, limit: 10 };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const res = await getComplaints(params);
      setComplaints(res.data?.items || []);
      setTotalPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load complaints.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createComplaint(formData);
      setCreateOpen(false);
      setFormData({ subject: '', category: 'Platform Feedback', description: '' });
      fetchComplaints();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit complaint.');
    } finally {
      setSaving(false);
    }
  };

  const openReviewModal = (item) => {
    setReviewItem(item);
    setReviewForm({
      status: item.status || 'In Review',
      adminResponse: item.adminResponse || ''
    });
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewItem) return;
    setSaving(true);
    try {
      await updateComplaint(reviewItem._id, reviewForm);
      setReviewItem(null);
      fetchComplaints();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update ticket.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteComplaint(deleteTarget._id);
      setDeleteTarget(null);
      fetchComplaints();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete ticket.');
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              Complaints &amp; Feedback
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              {user?.role === 'admin'
                ? 'Review user complaints, post official responses, and resolve issues.'
                : 'Submit complaints or suggestions and track administrator responses.'}
            </p>
          </div>
          {user?.role !== 'admin' && (
            <Button onClick={() => setCreateOpen(true)} className="flex items-center space-x-2">
              <Plus size={16} />
              <span>Submit Ticket</span>
            </Button>
          )}
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <Card>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <SearchBar
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search complaints by subject or details..."
              />
            </div>
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              options={STATUS_OPTIONS}
              placeholder="All Statuses"
            />
          </div>
        </Card>

        {loading ? (
          <div className="py-16">
            <Loader size="lg" />
          </div>
        ) : complaints.length === 0 ? (
          <EmptyState
            title="No complaints or feedback tickets"
            description="Everything looks smooth! Submit a ticket anytime if you need help."
            actionText={user?.role !== 'admin' ? 'Submit Ticket' : undefined}
            onAction={user?.role !== 'admin' ? () => setCreateOpen(true) : undefined}
          />
        ) : (
          <Card>
            <Table
              headers={['Subject & Details', 'Category', 'Submitted By', 'Admin Response', 'Status', 'Actions']}
              data={complaints}
              renderRow={(item) => (
                <tr key={item._id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-4 max-w-xs">
                    <p className="text-sm font-semibold text-slate-100">{item.subject}</p>
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{item.description}</p>
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant="primary">{item.category}</Badge>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-300">
                    <p className="font-semibold">{item.submittedBy?.name}</p>
                    <p className="text-slate-400 capitalize">{item.submittedBy?.role}</p>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-300 max-w-xs">
                    {item.adminResponse || <span className="text-slate-500 italic">Awaiting review</span>}
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant={STATUS_BADGE[item.status] || 'info'}>{item.status}</Badge>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      {user?.role === 'admin' && (
                        <Button size="sm" onClick={() => openReviewModal(item)}>
                          <MessageSquare size={13} className="mr-1" /> Respond
                        </Button>
                      )}
                      <Button variant="danger" size="sm" onClick={() => setDeleteTarget(item)}>
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </td>
                </tr>
              )}
            />
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} className="mt-4" />
          </Card>
        )}

        {/* Submit Ticket Modal */}
        <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Submit Complaint / Feedback">
          <form onSubmit={handleCreate} className="space-y-4">
            <Input
              label="Subject"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              placeholder="Brief summary of the issue or feedback"
              required
            />
            <Select
              label="Category"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              options={CATEGORIES}
              required
            />
            <Textarea
              label="Description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={4}
              placeholder="Describe the issue in detail..."
              required
            />
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Submitting...' : 'Submit Ticket'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* Admin Response Modal */}
        <Modal
          isOpen={Boolean(reviewItem)}
          onClose={() => setReviewItem(null)}
          title={reviewItem ? `Respond: ${reviewItem.subject}` : 'Review Ticket'}
        >
          {reviewItem && (
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 text-xs text-slate-300">
                {reviewItem.description}
              </div>
              <Select
                label="Ticket Status"
                value={reviewForm.status}
                onChange={(e) => setReviewForm({ ...reviewForm, status: e.target.value })}
                options={STATUS_OPTIONS}
                required
              />
              <Textarea
                label="Administrator Response"
                value={reviewForm.adminResponse}
                onChange={(e) => setReviewForm({ ...reviewForm, adminResponse: e.target.value })}
                rows={3}
                placeholder="Write a helpful resolution or status note..."
              />
              <div className="flex justify-end gap-3 pt-2">
                <Button variant="outline" onClick={() => setReviewItem(null)}>Cancel</Button>
                <Button type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Update Ticket'}
                </Button>
              </div>
            </form>
          )}
        </Modal>

        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          title="Delete Ticket?"
          message={`Delete complaint "${deleteTarget?.subject}"?`}
          confirmText="Delete"
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </DashboardLayout>
  );
};

export default Complaints;
