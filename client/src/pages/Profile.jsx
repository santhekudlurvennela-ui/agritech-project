import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getRoleLabel } from '../utils/roleRedirect';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Input from '../components/Input';
import Textarea from '../components/Textarea';
import Button from '../components/Button';
import Badge from '../components/Badge';

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    farmName: '',
    farmLocation: '',
    specialization: '',
    farmBio: ''
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        phone: user.phone || '',
        address: user.address || '',
        farmName: user.farmName || '',
        farmLocation: user.farmLocation || '',
        specialization: user.specialization || '',
        farmBio: user.farmBio || ''
      });
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (feedback.message) setFeedback({ type: '', message: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const result = await updateProfile(formData);
    setSaving(false);

    if (result.success) {
      setFeedback({ type: 'success', message: 'Profile updated successfully.' });
    } else {
      setFeedback({ type: 'error', message: result.message || 'Failed to update profile.' });
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-3xl mx-auto">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            {user?.role === 'farmer' ? 'Farmer & Business Profile' : 'My Account Profile'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage your personal contact information{user?.role === 'farmer' ? ' and agricultural business details' : ''}.
          </p>
        </div>

        <Card>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-800">
            <div className="flex items-center space-x-4">
              <div className="h-16 w-16 rounded-full bg-indigo-600/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 text-2xl font-bold">
                {user?.name ? user.name[0].toUpperCase() : 'U'}
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">{user?.name}</h3>
                <p className="text-sm text-slate-400">{user?.email}</p>
              </div>
            </div>
            <Badge variant="primary">{getRoleLabel(user?.role)}</Badge>
          </div>

          <form onSubmit={handleSubmit} className="pt-6 space-y-4">
            {feedback.message && (
              <div
                className={`text-xs px-4 py-3 rounded-lg border ${
                  feedback.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                    : 'bg-red-500/10 border-red-500/20 text-red-400'
                }`}
              >
                {feedback.message}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />
              <Input
                label="Phone Number"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+91-9876543210"
              />
            </div>

            <Input
              label="Address"
              name="address"
              value={formData.address}
              onChange={handleChange}
              placeholder="Street, City, State"
            />

            {user?.role === 'farmer' && (
              <div className="pt-4 border-t border-slate-800 space-y-4">
                <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-widest">
                  Agricultural Business Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Farm Name"
                    name="farmName"
                    value={formData.farmName}
                    onChange={handleChange}
                    placeholder="Green Valley Farm"
                  />
                  <Input
                    label="Farm Location"
                    name="farmLocation"
                    value={formData.farmLocation}
                    onChange={handleChange}
                    placeholder="Nashik, Maharashtra"
                  />
                </div>
                <Input
                  label="Primary Specialization"
                  name="specialization"
                  value={formData.specialization}
                  onChange={handleChange}
                  placeholder="Organic Vegetables, Fruits, Millets"
                />
                <Textarea
                  label="Farm Description / Bio"
                  name="farmBio"
                  value={formData.farmBio}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Describe your farming practices and produce quality..."
                />
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Profile;
