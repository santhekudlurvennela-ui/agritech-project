import React, { useEffect, useState, useCallback } from 'react';
import { CreditCard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getLeaseRequests, updateLeaseStatus, payLeaseDeposit } from '../services/leaseService';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Select from '../components/Select';
import Pagination from '../components/Pagination';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

const STATUS_OPTIONS = [
  { value: 'Pending', label: 'Pending' },
  { value: 'Approved', label: 'Approved / Accepted' },
  { value: 'Rejected', label: 'Rejected' },
  { value: 'Cancelled', label: 'Cancelled' }
];

const SCOPE_OPTIONS = [
  { value: 'incoming', label: 'Incoming Requests (My Lands)' },
  { value: 'sent', label: 'My Sent Requests' }
];

const STATUS_BADGE = {
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'danger',
  Cancelled: 'secondary'
};

const LeaseRequests = () => {
  const { user } = useAuth();
  const [leases, setLeases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [scopeFilter, setScopeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [confirmAction, setConfirmAction] = useState(null);

  const fetchLeases = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = { page, limit: 10 };
      if (statusFilter) params.status = statusFilter;
      if (scopeFilter && user?.role === 'farmer') params.scope = scopeFilter;

      const res = await getLeaseRequests(params);
      setLeases(res.data?.items || []);
      setTotalPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load lease requests.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, scopeFilter, user?.role]);

  useEffect(() => {
    fetchLeases();
  }, [fetchLeases]);

  const handleStatusUpdate = async (id, status) => {
    try {
      await updateLeaseStatus(id, status);
      setSuccessMsg(`Lease request ${status === 'Approved' ? 'accepted' : status.toLowerCase()}.`);
      fetchLeases();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update lease request.');
    }
  };

  const handlePayDeposit = async (id) => {
    try {
      const res = await payLeaseDeposit(id);
      setSuccessMsg(`Lease deposit paid! Ref: ${res.data?.transactionId}`);
      fetchLeases();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to process lease deposit.');
    }
  };

  const handleConfirmed = async () => {
    if (!confirmAction) return;
    await handleStatusUpdate(confirmAction.id, confirmAction.status);
    setConfirmAction(null);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            Land Lease Requests
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {user?.role === 'landowner'
              ? 'Review incoming lease proposals for your agricultural land listings.'
              : user?.role === 'farmer'
                ? 'Manage incoming lease requests for your listed lands and track requests you submitted.'
                : 'Track your submitted land lease requests and approval statuses.'}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Select
              label="Filter by Status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              options={STATUS_OPTIONS}
              placeholder="All Lease Requests"
            />
            {user?.role === 'farmer' && (
              <Select
                label="Request View"
                value={scopeFilter}
                onChange={(e) => {
                  setScopeFilter(e.target.value);
                  setPage(1);
                }}
                options={SCOPE_OPTIONS}
                placeholder="All (Incoming & Sent)"
              />
            )}
          </div>
        </Card>

        {loading ? (
          <div className="py-16">
            <Loader size="lg" />
          </div>
        ) : leases.length === 0 ? (
          <EmptyState
            title="No lease requests found"
            description="Lease requests submitted by customers or farmers will appear here."
          />
        ) : (
          <Card>
            <Table
              headers={['Land Parcel', 'Applicant & Owner', 'Terms & Crop', 'Status', 'Deposit', 'Actions']}
              data={leases}
              renderRow={(req) => {
                const isApplicant = req.farmer?._id === user?._id;
                const isListingOwner = req.landowner?._id === user?._id;
                const canReview = isListingOwner || user?.role === 'admin';

                return (
                  <tr key={req._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-slate-100">{req.land?.title || 'Land'}</p>
                      <p className="text-xs text-slate-400">
                        {req.land?.location} • {req.land?.areaInAcres} acres ({req.land?.soilType})
                      </p>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-300 space-y-1">
                      <p>
                        Applicant: <strong>{req.farmer?.name}</strong>{' '}
                        <span className="text-slate-400">({req.farmer?.phone || req.farmer?.email})</span>
                      </p>
                      <p>
                        Owner: <strong>{req.landowner?.name}</strong>
                      </p>
                      {req.message && <p className="text-slate-400 italic">"{req.message}"</p>}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-300 space-y-1">
                      <p className="font-semibold text-emerald-400">
                        ₹{req.offeredPricePerMonth}/mo × {req.durationMonths} mos
                      </p>
                      <p>Crop: {req.intendedCrop}</p>
                      <p className="text-slate-400">
                        Start: {new Date(req.startDate).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={STATUS_BADGE[req.status] || 'info'}>
                        {req.status === 'Approved' ? 'Accepted' : req.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-xs">
                      <Badge variant={req.paymentStatus === 'Paid' ? 'success' : 'warning'}>
                        {req.paymentStatus}
                      </Badge>
                      {req.transactionId && (
                        <p className="text-[11px] font-mono text-slate-400 mt-1">{req.transactionId}</p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-2">
                        {canReview && req.status === 'Pending' && (
                          <>
                            <Button
                              variant="success"
                              size="sm"
                              onClick={() =>
                                setConfirmAction({
                                  id: req._id,
                                  status: 'Approved',
                                  title: 'Accept Lease Request?',
                                  message: 'Accepting this request will mark the land parcel as leased.'
                                })
                              }
                            >
                              Accept
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() =>
                                setConfirmAction({
                                  id: req._id,
                                  status: 'Rejected',
                                  title: 'Reject Lease Request?',
                                  message: 'Reject this lease request?'
                                })
                              }
                            >
                              Reject
                            </Button>
                          </>
                        )}

                        {isApplicant && !isListingOwner && req.status === 'Pending' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setConfirmAction({
                                id: req._id,
                                status: 'Cancelled',
                                title: 'Cancel Lease Request?',
                                message: 'Withdraw your pending lease request?'
                              })
                            }
                          >
                            Cancel
                          </Button>
                        )}

                        {isApplicant && req.status === 'Approved' && req.paymentStatus === 'Unpaid' && (
                          <Button size="sm" onClick={() => handlePayDeposit(req._id)}>
                            <CreditCard size={13} className="mr-1" /> Pay Deposit
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              }}
            />
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} className="mt-4" />
          </Card>
        )}

        <ConfirmDialog
          isOpen={Boolean(confirmAction)}
          title={confirmAction?.title}
          message={confirmAction?.message}
          confirmText="Confirm"
          onConfirm={handleConfirmed}
          onCancel={() => setConfirmAction(null)}
        />
      </div>
    </DashboardLayout>
  );
};

export default LeaseRequests;
