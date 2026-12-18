import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, CheckCircle2, FileSignature } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getMyLands } from '../services/landService';
import { getLeaseRequests } from '../services/leaseService';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

const LandownerDashboard = () => {
  const { user } = useAuth();
  const [lands, setLands] = useState([]);
  const [leases, setLeases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadOwnerData = async () => {
      try {
        setLoading(true);
        const [landRes, leaseRes] = await Promise.all([
          getMyLands({ page: 1, limit: 50 }),
          getLeaseRequests({ page: 1, limit: 20 })
        ]);
        setLands(landRes.data?.items || []);
        setLeases(leaseRes.data?.items || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load landowner dashboard.');
      } finally {
        setLoading(false);
      }
    };
    loadOwnerData();
  }, []);

  const availableLands = lands.filter((l) => l.isAvailable).length;
  const pendingLeases = leases.filter((r) => r.status === 'Pending').length;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              Landowner Portal — {user?.name}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              List agricultural land parcels and review lease requests from farmers.
            </p>
          </div>
          <Link to="/landowner/lands">
            <Button>Manage Land Listings</Button>
          </Link>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-16">
            <Loader size="lg" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">Listed Lands</p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">{lands.length}</p>
                  </div>
                  <MapPin className="text-indigo-400" size={22} />
                </div>
              </Card>
              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">Available for Lease</p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">{availableLands}</p>
                  </div>
                  <CheckCircle2 className="text-emerald-400" size={22} />
                </div>
              </Card>
              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">Pending Requests</p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">{pendingLeases}</p>
                  </div>
                  <FileSignature className="text-amber-400" size={22} />
                </div>
              </Card>
            </div>

            <Card
              title="Incoming Lease Requests"
              subtitle="Approve or reject farmer lease applications"
              footer={
                <Link to="/leases" className="text-xs font-semibold text-indigo-400 hover:underline">
                  Manage all lease requests →
                </Link>
              }
            >
              {leases.length === 0 ? (
                <EmptyState
                  title="No lease requests yet"
                  description="Once farmers request to lease your land, they will appear here."
                />
              ) : (
                <div className="space-y-3">
                  {leases.slice(0, 5).map((req) => (
                    <div key={req._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-slate-900/50 border border-slate-800">
                      <div>
                        <p className="text-sm font-semibold text-slate-100">{req.land?.title}</p>
                        <p className="text-xs text-slate-400">
                          Farmer: {req.farmer?.name} • Crop: {req.intendedCrop} • ₹{req.offeredPricePerMonth}/mo ({req.durationMonths} mos)
                        </p>
                      </div>
                      <Badge variant={req.status === 'Approved' ? 'success' : req.status === 'Pending' ? 'warning' : 'danger'}>
                        {req.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default LandownerDashboard;
