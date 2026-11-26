import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  Camera,
  Check,
  CheckCircle2,
  Droplet,
  Edit3,
  History,
  Hospital,
  Lock,
  Mail,
  MapPin,
  Phone,
  Plus,
  Shield,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { IndiaLocationSelector } from '../components/IndiaLocationSelector';
import { useAuth } from '../context/AuthContext';
import {
  formatIndianMobile,
  formatIST,
  formatISTDateOnly,
  isValidIndianMobile,
  isValidIndianPin,
} from '../data/indiaLocations';
import {
  BLOOD_GROUPS,
  type BloodGroup,
  type BloodRequest,
  type DonorGender,
  type DonorPrivacyPreferences,
  type DonorProfile,
  type DonorResponseItem,
  type IndianLocation,
  type NotificationRecord,
  type RequestStatus,
  type ResponseStatus,
} from '../types/blood';

interface DashboardPayload {
  donorProfile: DonorProfile | null;
  myRequests: BloodRequest[];
  myPledges: Array<{ request: BloodRequest; pledge: DonorResponseItem }>;
  incomingRequests: BloodRequest[];
  notifications: NotificationRecord[];
}

export function DashboardPage() {
  const {
    isAuthenticated,
    user,
    donorProfile,
    updateUser,
    updateDonorProfile,
    setUnreadNotifications,
    logout,
    apiFetch,
  } = useAuth();
  const routeLocation = useLocation();

  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Full profile editor state
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editBloodGroup, setEditBloodGroup] = useState<BloodGroup>('O+');
  const [editAge, setEditAge] = useState(25);
  const [editGender, setEditGender] = useState<DonorGender>('Prefer not to say');
  const [editWeight, setEditWeight] = useState(65);
  const [editLastDonation, setEditLastDonation] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editPicture, setEditPicture] = useState('');
  const [privacyDraft, setPrivacyDraft] = useState<DonorPrivacyPreferences>({
    allowDirectContact: true,
    showPhoneWithConsent: false,
    showLastDonationDate: true,
  });
  const [locationDraft, setLocationDraft] = useState<Partial<IndianLocation>>({});
  const [savingDonor, setSavingDonor] = useState(false);

  // Account & Password settings state
  const [showAccountSettings, setShowAccountSettings] = useState(false);
  const [acctName, setAcctName] = useState('');
  const [acctPhone, setAcctPhone] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);

  // Log donation form state
  const [showLogDonation, setShowLogDonation] = useState(false);
  const [histHospital, setHistHospital] = useState('');
  const [histCity, setHistCity] = useState('');
  const [histDate, setHistDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [histNotes, setHistNotes] = useState('');
  const [loggingDonation, setLoggingDonation] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await apiFetch<DashboardPayload>('/api/dashboard');
      setData(payload);
      setUnreadNotifications(payload.notifications.filter((n) => !n.isRead).length);

      if (payload.donorProfile) {
        const dp = payload.donorProfile;
        updateDonorProfile(dp);
        setEditName(dp.fullName);
        setEditPhone(dp.phone || user?.phone || '');
        setEditBloodGroup(dp.bloodGroup);
        setEditAge(dp.age);
        setEditGender(dp.gender || 'Prefer not to say');
        setEditWeight(dp.weightKg);
        setEditLastDonation(dp.lastDonationDate ? dp.lastDonationDate.slice(0, 10) : '');
        setEditNotes(dp.medicalNotes || '');
        setEditPicture(dp.profilePicture || '');
        setPrivacyDraft(
          dp.privacyPreferences || {
            allowDirectContact: true,
            showPhoneWithConsent: false,
            showLastDonationDate: true,
          }
        );
        setLocationDraft(dp.location);
        if (!histCity) setHistCity(dp.location.city);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, updateDonorProfile, setUnreadNotifications, histCity, user?.phone]);

  useEffect(() => {
    if (user) {
      setAcctName(user.fullName);
      setAcctPhone(user.phone);
    }
  }, [user]);

  useEffect(() => {
    if (isAuthenticated) {
      void loadDashboard();
    }
  }, [isAuthenticated, loadDashboard]);

  useEffect(() => {
    if (routeLocation.hash === '#notifications') {
      const el = document.getElementById('notifications');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [routeLocation.hash, loading]);

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  const activeDonor = data?.donorProfile ?? donorProfile;
  const notifications = data?.notifications ?? [];
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleToggleAvailability = async () => {
    if (!activeDonor) return;
    setSavingDonor(true);
    setError(null);
    try {
      const res = await apiFetch<{ donorProfile: DonorProfile }>('/api/donors/me', {
        method: 'PATCH',
        body: JSON.stringify({ isAvailable: !activeDonor.isAvailable }),
      });
      updateDonorProfile(res.donorProfile);
      setData((prev) => (prev ? { ...prev, donorProfile: res.donorProfile } : prev));
      setNotice(
        res.donorProfile.isAvailable
          ? 'Your donor status is now Available.'
          : 'Your donor status is paused.'
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingDonor(false);
    }
  };

  const handlePictureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Profile picture must be a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > 200 * 1024) {
      setError('Please choose an image smaller than 200 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditPicture(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (editPhone && !isValidIndianMobile(editPhone)) {
      setError('Please enter a valid 10-digit Indian mobile number (+91).');
      return;
    }
    if (!locationDraft.pincode || !isValidIndianPin(locationDraft.pincode)) {
      setError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    setSavingDonor(true);
    try {
      const res = await apiFetch<{ donorProfile: DonorProfile }>('/api/donors/me', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: editName,
          phone: editPhone,
          bloodGroup: editBloodGroup,
          age: editAge,
          gender: editGender,
          weightKg: editWeight,
          lastDonationDate: editLastDonation || null,
          medicalNotes: editNotes,
          profilePicture: editPicture,
          privacyPreferences: privacyDraft,
          location: locationDraft,
        }),
      });
      updateDonorProfile(res.donorProfile);
      if (res.donorProfile.phone) {
        updateUser({
          ...user,
          fullName: res.donorProfile.fullName,
          phone: res.donorProfile.phone,
        });
      }
      setData((prev) => (prev ? { ...prev, donorProfile: res.donorProfile } : prev));
      setEditingProfile(false);
      setNotice('Donor profile, mobile number, privacy, and Indian location updated.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingDonor(false);
    }
  };

  const handleSaveAccountSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidIndianMobile(acctPhone)) {
      setError('Please enter a valid 10-digit Indian mobile number (+91).');
      return;
    }
    setSavingAccount(true);
    try {
      const payload: Record<string, unknown> = {
        fullName: acctName,
        phone: acctPhone,
      };
      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }
      const res = await apiFetch<{ user: typeof user; donorProfile: DonorProfile | null }>(
        '/api/account/settings',
        {
          method: 'PATCH',
          body: JSON.stringify(payload),
        }
      );
      if (res.user) updateUser(res.user);
      if (res.donorProfile) updateDonorProfile(res.donorProfile);
      setCurrentPassword('');
      setNewPassword('');
      setShowAccountSettings(false);
      setNotice('Account settings and mobile number updated.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingAccount(false);
    }
  };

  const handleSelfDeactivate = async () => {
    setSavingAccount(true);
    setError(null);
    try {
      await apiFetch('/api/account/settings', {
        method: 'PATCH',
        body: JSON.stringify({ deactivateAccount: true }),
      });
      logout();
    } catch (err) {
      setError((err as Error).message);
      setSavingAccount(false);
    }
  };

  const handleLogDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingDonation(true);
    setError(null);
    try {
      const res = await apiFetch<{ donorProfile: DonorProfile }>('/api/donors/me/donations', {
        method: 'POST',
        body: JSON.stringify({
          hospitalName: histHospital,
          city: histCity,
          date: histDate,
          units: 1,
          notes: histNotes,
        }),
      });
      updateDonorProfile(res.donorProfile);
      setData((prev) => (prev ? { ...prev, donorProfile: res.donorProfile } : prev));
      setHistHospital('');
      setHistNotes('');
      setShowLogDonation(false);
      setNotice('Donation recorded in your history.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoggingDonation(false);
    }
  };

  const handleQuickPledge = async (reqId: string) => {
    setError(null);
    try {
      await apiFetch(`/api/requests/${encodeURIComponent(reqId)}/respond`, {
        method: 'POST',
        body: JSON.stringify({
          etaMinutes: 30,
          message: 'Compatible donor responding from Dashboard. Ready to coordinate.',
        }),
      });
      setNotice('Thank you! Your pledge has been sent to the hospital coordinator.');
      await loadDashboard();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleStatusChange = async (requestId: string, status: RequestStatus) => {
    try {
      await apiFetch(`/api/requests/${encodeURIComponent(requestId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setNotice(`Blood request marked as ${status}.`);
      await loadDashboard();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleResponseStatusChange = async (responseId: string, status: ResponseStatus) => {
    try {
      await apiFetch(`/api/responses/${encodeURIComponent(responseId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setNotice(`Donor response updated to ${status}. Donor notified in-app.`);
      await loadDashboard();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    try {
      await apiFetch(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
      setData((prev) => {
        if (!prev) return prev;
        const nextList = prev.notifications.map((n) =>
          n.id === id ? { ...n, isRead: true } : n
        );
        setUnreadNotifications(nextList.filter((n) => !n.isRead).length);
        return { ...prev, notifications: nextList };
      });
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiFetch('/api/notifications/read-all', { method: 'POST' });
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
        };
      });
      setUnreadNotifications(0);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-200 pb-6">
        <div>
          <p className="text-xs font-medium text-neutral-500">
            Account Dashboard · {user.role.toUpperCase()} · Asia/Kolkata (IST)
          </p>
          <h1 className="font-display font-extrabold text-3xl text-[#252525] tracking-tight mt-1">
            {activeDonor?.fullName || user.fullName}
          </h1>
          <p className="text-sm text-neutral-600 mt-0.5 tabular-nums">
            {user.email} · {formatIndianMobile(user.phone)}
            {user.organization ? ` · ${user.organization}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {user.role === 'admin' && (
            <Link
              to="/admin"
              className="px-4 py-2.5 rounded-lg border border-[#C62828] text-[#C62828] bg-white text-sm font-semibold hover:bg-[#C62828]/5"
            >
              Admin Console
            </Link>
          )}
          <button
            type="button"
            onClick={() => setShowAccountSettings((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-neutral-300 bg-white text-sm font-semibold text-[#252525] hover:bg-neutral-50 cursor-pointer"
          >
            <Lock className="w-4 h-4 text-neutral-600" />
            <span>Account Settings</span>
          </button>
          <Link
            to="/emergency-requests?create=true"
            className="px-4 py-2.5 rounded-lg bg-[#C62828] text-white text-sm font-semibold hover:bg-[#8E0000]"
          >
            New Blood Request
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#D32F2F]/10 border border-[#D32F2F]/25 text-sm text-[#D32F2F]">
          {error}
        </div>
      )}

      {notice && (
        <div className="p-4 rounded-xl bg-[#2E7D32]/10 border border-[#2E7D32]/25 text-sm text-[#2E7D32] flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{notice}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Account & Security Settings Panel */}
      {showAccountSettings && (
        <section className="bg-white rounded-xl border border-neutral-200 p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
            <div>
              <h2 className="font-display font-bold text-lg text-[#252525]">
                Account Settings &amp; Security
              </h2>
              <p className="text-xs text-neutral-600">
                Update your Indian mobile number (+91), password, or account status.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAccountSettings(false)}
              className="text-xs font-semibold text-neutral-600 hover:underline cursor-pointer"
            >
              Close
            </button>
          </div>

          <form onSubmit={handleSaveAccountSettings} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Account Full Name
                </label>
                <input
                  type="text"
                  required
                  value={acctName}
                  onChange={(e) => setAcctName(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Indian Mobile (+91)
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-neutral-300 bg-neutral-100 text-xs font-mono text-neutral-700">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={acctPhone}
                    onChange={(e) => setAcctPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    className="w-full rounded-r-lg border border-neutral-300 px-3 py-2 text-sm font-mono tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Current Password (required only if changing password)
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  New Password (min 8 chars)
                </label>
                <input
                  type="password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Leave blank to keep current password"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-neutral-200">
              {user.role !== 'admin' ? (
                <div className="flex items-center gap-3">
                  {!confirmDeactivate ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeactivate(true)}
                      className="text-xs font-semibold text-[#D32F2F] hover:underline cursor-pointer"
                    >
                      Deactivate My Account
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-[#D32F2F] font-medium">Confirm deactivation?</span>
                      <button
                        type="button"
                        disabled={savingAccount}
                        onClick={handleSelfDeactivate}
                        className="px-3 py-1 rounded bg-[#D32F2F] text-white font-semibold cursor-pointer"
                      >
                        Yes, Deactivate
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeactivate(false)}
                        className="px-2.5 py-1 rounded border border-neutral-300 text-neutral-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <span className="text-xs text-neutral-500">
                  Admin accounts must be managed via the Admin Console.
                </span>
              )}

              <button
                type="submit"
                disabled={savingAccount}
                className="px-5 py-2 rounded-lg bg-[#C62828] text-white text-xs font-semibold hover:bg-[#8E0000] cursor-pointer"
              >
                {savingAccount ? 'Saving…' : 'Save Account Settings'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Donor Availability & Full Profile Editor Card */}
      <section className="bg-white rounded-xl border border-neutral-200 p-6 space-y-5">
        {activeDonor ? (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                {activeDonor.profilePicture ? (
                  <img
                    src={activeDonor.profilePicture}
                    alt={activeDonor.fullName}
                    className="w-14 h-14 rounded-xl object-cover border border-neutral-200 shrink-0"
                  />
                ) : (
                  <span className="w-14 h-14 rounded-xl bg-[#C62828] text-white font-display font-extrabold text-2xl flex items-center justify-center shrink-0">
                    {activeDonor.bloodGroup}
                  </span>
                )}
                <div>
                  <h2 className="font-display font-bold text-lg text-[#252525]">
                    {activeDonor.bloodGroup} Donor Registry Status · {activeDonor.age} yrs ·{' '}
                    {activeDonor.weightKg} kg
                  </h2>
                  <p className="text-sm text-neutral-600 flex items-center gap-1.5 mt-0.5">
                    <MapPin className="w-4 h-4 text-neutral-400" aria-hidden="true" />
                    <span>
                      {activeDonor.location.address ? `${activeDonor.location.address}, ` : ''}
                      {activeDonor.location.area}, {activeDonor.location.city},{' '}
                      {activeDonor.location.state} –{' '}
                      <span className="font-mono tabular-nums">{activeDonor.location.pincode}</span>
                    </span>
                  </p>
                  <p className="text-xs text-neutral-500 mt-1 tabular-nums">
                    Last donation: {formatISTDateOnly(activeDonor.lastDonationDate)} · Total
                    donations: {activeDonor.totalDonations} · Direct Contact:{' '}
                    {activeDonor.privacyPreferences?.allowDirectContact !== false
                      ? 'Enabled'
                      : 'Restricted'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={savingDonor}
                  onClick={handleToggleAvailability}
                  className={`px-4 py-2.5 rounded-lg text-sm font-semibold border transition-colors cursor-pointer ${
                    activeDonor.isAvailable
                      ? 'bg-[#2E7D32] border-[#2E7D32] text-white hover:bg-[#1B5E20]'
                      : 'bg-white border-neutral-300 text-[#252525] hover:bg-neutral-50'
                  }`}
                >
                  {activeDonor.isAvailable ? 'Available to Donate' : 'Paused (Mark Available)'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProfile((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-neutral-300 text-sm font-medium text-[#252525] hover:bg-neutral-50 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>{editingProfile ? 'Cancel Edit' : 'Edit Profile & Privacy'}</span>
                </button>
              </div>
            </div>

            {editingProfile && (
              <form
                onSubmit={handleSaveProfile}
                className="pt-5 border-t border-neutral-200 space-y-5"
              >
                {/* Profile Picture Upload */}
                <div className="flex flex-wrap items-center gap-4">
                  {editPicture ? (
                    <img
                      src={editPicture}
                      alt="Profile preview"
                      className="w-16 h-16 rounded-xl object-cover border border-neutral-200"
                    />
                  ) : (
                    <span className="w-16 h-16 rounded-xl bg-neutral-100 border border-neutral-200 flex items-center justify-center text-neutral-400">
                      <Camera className="w-6 h-6" />
                    </span>
                  )}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="px-3.5 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-[#252525] hover:bg-neutral-50 cursor-pointer">
                        <span>Upload Profile Picture</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handlePictureUpload}
                          className="sr-only"
                        />
                      </label>
                      {editPicture && (
                        <button
                          type="button"
                          onClick={() => setEditPicture('')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#D32F2F] hover:bg-[#D32F2F]/5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      Optional PNG, JPEG, or WebP under 200 KB.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                      Indian Mobile (+91)
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                      Blood Group
                    </label>
                    <select
                      value={editBloodGroup}
                      onChange={(e) => setEditBloodGroup(e.target.value as BloodGroup)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white font-semibold"
                    >
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                      Age (18–65)
                    </label>
                    <input
                      type="number"
                      min={18}
                      max={65}
                      value={editAge}
                      onChange={(e) => setEditAge(Number(e.target.value))}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                      Gender
                    </label>
                    <select
                      value={editGender}
                      onChange={(e) => setEditGender(e.target.value as DonorGender)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="Prefer not to say">Prefer not to say</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                      Weight (kg, min 45)
                    </label>
                    <input
                      type="number"
                      min={45}
                      max={180}
                      value={editWeight}
                      onChange={(e) => setEditWeight(Number(e.target.value))}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                      Last Donation Date
                    </label>
                    <input
                      type="date"
                      value={editLastDonation}
                      onChange={(e) => setEditLastDonation(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                      Medical / Availability Notes
                    </label>
                    <input
                      type="text"
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <IndiaLocationSelector
                  value={locationDraft}
                  onChange={setLocationDraft}
                  showAddressField
                />

                {/* Privacy Preferences */}
                <div className="pt-4 border-t border-neutral-200 space-y-2.5">
                  <p className="text-xs font-semibold text-[#252525] flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-[#C62828]" />
                    <span>Privacy &amp; Contact Preferences</span>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-neutral-700">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={privacyDraft.allowDirectContact}
                        onChange={(e) =>
                          setPrivacyDraft((p) => ({
                            ...p,
                            allowDirectContact: e.target.checked,
                          }))
                        }
                        className="accent-[#C62828] mt-0.5"
                      />
                      <span>Allow verified signed-in users to send direct coordination alerts</span>
                    </label>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={privacyDraft.showPhoneWithConsent}
                        onChange={(e) =>
                          setPrivacyDraft((p) => ({
                            ...p,
                            showPhoneWithConsent: e.target.checked,
                          }))
                        }
                        className="accent-[#C62828] mt-0.5"
                      />
                      <span>Show masked mobile digits (+91 ••••• 56789) on public profile</span>
                    </label>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={privacyDraft.showLastDonationDate}
                        onChange={(e) =>
                          setPrivacyDraft((p) => ({
                            ...p,
                            showLastDonationDate: e.target.checked,
                          }))
                        }
                        className="accent-[#C62828] mt-0.5"
                      />
                      <span>Display last donation date publicly for eligibility clarity</span>
                    </label>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingDonor}
                    className="px-5 py-2.5 rounded-lg bg-[#C62828] text-white text-sm font-semibold hover:bg-[#8E0000] cursor-pointer"
                  >
                    {savingDonor ? 'Saving…' : 'Save Profile Changes'}
                  </button>
                </div>
              </form>
            )}
          </>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-lg text-[#252525]">
                Register as a Blood Donor
              </h2>
              <p className="text-sm text-neutral-600 mt-1">
                Activate your donor profile with your blood group and Indian PIN code to appear in
                local emergency searches.
              </p>
            </div>
            <Link
              to="/become-a-donor"
              className="px-5 py-2.5 rounded-lg bg-[#C62828] text-white text-sm font-semibold hover:bg-[#8E0000] whitespace-nowrap shrink-0"
            >
              Activate Donor Profile
            </Link>
          </div>
        )}
      </section>

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Incoming Requests, Previous Responses, My Requests */}
        <div className="lg:col-span-7 space-y-8">
          {/* Incoming Compatible Blood Requests (for Donors) */}
          {activeDonor && (
            <section className="space-y-4">
              <h2 className="font-display font-bold text-xl text-[#252525]">
                Incoming Compatible Requests Near You ({data?.incomingRequests.length ?? 0})
              </h2>

              {loading ? (
                <div className="h-28 rounded-xl border border-neutral-200 bg-white animate-pulse" />
              ) : !data || data.incomingRequests.length === 0 ? (
                <div className="bg-white rounded-xl border border-neutral-200 p-6 text-sm text-neutral-600">
                  No pending compatible requests in {activeDonor.location.state} right now.
                </div>
              ) : (
                <div className="space-y-3">
                  {data.incomingRequests.map((req) => (
                    <article
                      key={req.id}
                      className="bg-white rounded-xl border border-neutral-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-[#D32F2F] flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>
                            {req.urgency} · {req.bloodGroup} Needed ({req.unitsFulfilled}/
                            {req.unitsRequired} units)
                          </span>
                        </p>
                        <h3 className="font-display font-bold text-base text-[#252525]">
                          {req.hospitalName}
                        </h3>
                        <p className="text-xs text-neutral-600">
                          {req.location.area}, {req.location.city}, {req.location.state} (PIN{' '}
                          <span className="font-mono tabular-nums">{req.location.pincode}</span>) ·
                          Patient: {req.patientName}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleQuickPledge(req.id)}
                        className="px-4 py-2 rounded-lg bg-[#C62828] text-white text-xs font-semibold hover:bg-[#8E0000] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Pledge to Donate
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Previous Donor Responses / Pledges */}
          <section className="space-y-4">
            <h2 className="font-display font-bold text-xl text-[#252525]">
              My Previous Donor Responses ({data?.myPledges.length ?? 0})
            </h2>

            {!data || data.myPledges.length === 0 ? (
              <div className="bg-white rounded-xl border border-neutral-200 p-6 text-sm text-neutral-600">
                No donation responses recorded yet. Browse{' '}
                <Link
                  to="/emergency-requests"
                  className="text-[#C62828] font-semibold hover:underline"
                >
                  Emergency Requests
                </Link>{' '}
                to respond to a hospital need.
              </div>
            ) : (
              <div className="space-y-3">
                {data.myPledges.map(({ request, pledge }) => (
                  <div
                    key={pledge.id}
                    className="bg-white rounded-xl border border-neutral-200 p-5 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-[#2E7D32] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          Status: {pledge.status} · ETA {pledge.etaMinutes} mins ·{' '}
                          {formatIST(pledge.responseDate)}
                        </span>
                      </p>
                      <p className="font-display font-bold text-base text-[#252525]">
                        {request.bloodGroup} for {request.patientName} at {request.hospitalName}
                      </p>
                      <p className="text-xs text-neutral-600">
                        Coordinator: {request.contactName} (
                        {formatIndianMobile(request.contactPhone)})
                      </p>
                      {pledge.message && (
                        <p className="text-xs text-neutral-500 pt-0.5">Note: “{pledge.message}”</p>
                      )}
                    </div>
                    <Droplet className="w-5 h-5 text-[#C62828] shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* My Emergency Blood Requests */}
          <section className="space-y-4">
            <h2 className="font-display font-bold text-xl text-[#252525]">
              My Emergency Blood Requests ({data?.myRequests.length ?? 0})
            </h2>

            {loading ? (
              <div className="h-32 rounded-xl border border-neutral-200 bg-white animate-pulse" />
            ) : !data || data.myRequests.length === 0 ? (
              <div className="bg-white rounded-xl border border-neutral-200 p-6 text-sm text-neutral-600">
                You have not submitted any emergency blood requests yet.
              </div>
            ) : (
              <div className="space-y-4">
                {data.myRequests.map((req) => (
                  <article
                    key={req.id}
                    className="bg-white rounded-xl border border-neutral-200 p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-neutral-500 tabular-nums">
                          {req.urgency} · Posted {formatIST(req.createdAt)}
                        </p>
                        <h3 className="font-display font-bold text-lg text-[#252525] mt-0.5">
                          {req.bloodGroup} for {req.patientName} ({req.unitsFulfilled}/
                          {req.unitsRequired} units)
                        </h3>
                        <p className="text-xs text-neutral-600 mt-1 flex items-center gap-1.5">
                          <Hospital className="w-3.5 h-3.5 text-[#C62828]" />
                          <span>
                            {req.hospitalName}, {req.location.city} ({req.location.pincode})
                          </span>
                        </p>
                      </div>

                      <select
                        aria-label={`Status for ${req.patientName}`}
                        value={req.status}
                        onChange={(e) => handleStatusChange(req.id, e.target.value as RequestStatus)}
                        className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold bg-white"
                      >
                        <option value="Open">Open</option>
                        <option value="Partially Fulfilled">Partially Fulfilled</option>
                        <option value="Fulfilled">Fulfilled</option>
                        <option value="Closed">Closed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>

                    {req.responses.length > 0 && (
                      <div className="pt-3 border-t border-neutral-200 divide-y divide-neutral-200">
                        <p className="text-xs font-semibold text-neutral-700 pb-2">
                          Pledged Donors ({req.responses.length})
                        </p>
                        {req.responses.map((resp) => (
                          <div
                            key={resp.id}
                            className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-[#252525]">
                                {resp.donorName} ({resp.donorBloodGroup}) ·{' '}
                                <span className="font-mono text-[#C62828] tabular-nums">
                                  {formatIndianMobile(resp.donorPhone)}
                                </span>
                              </p>
                              <p className="text-neutral-600 mt-0.5">{resp.message}</p>
                            </div>
                            <select
                              aria-label={`Response status for ${resp.donorName}`}
                              value={resp.status}
                              onChange={(e) =>
                                handleResponseStatusChange(
                                  resp.id,
                                  e.target.value as ResponseStatus
                                )
                              }
                              className="rounded-lg border border-neutral-300 px-2.5 py-1 text-xs font-semibold bg-white"
                            >
                              <option value="Pledged">Pledged</option>
                              <option value="Confirmed">Confirmed</option>
                              <option value="Completed">Completed</option>
                              <option value="Declined">Declined</option>
                            </select>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Donation History & Notification Center */}
        <aside className="lg:col-span-5 space-y-8">
          {/* Donation History */}
          {activeDonor && (
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-[#C62828]" aria-hidden="true" />
                  <h2 className="font-display font-bold text-xl text-[#252525]">
                    Donation History ({activeDonor.donationHistory?.length ?? 0})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLogDonation((prev) => !prev)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-[#252525] hover:bg-neutral-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showLogDonation ? 'Cancel' : 'Log Donation'}</span>
                </button>
              </div>

              {showLogDonation && (
                <form
                  onSubmit={handleLogDonation}
                  className="bg-white rounded-xl border border-neutral-200 p-4 space-y-3"
                >
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Hospital / Blood Bank Name
                    </label>
                    <input
                      type="text"
                      required
                      value={histHospital}
                      onChange={(e) => setHistHospital(e.target.value)}
                      placeholder="e.g. Durgapur Steel Plant Main Hospital"
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Indian City
                      </label>
                      <input
                        type="text"
                        required
                        value={histCity}
                        onChange={(e) => setHistCity(e.target.value)}
                        placeholder="e.g. Durgapur"
                        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Date
                      </label>
                      <input
                        type="date"
                        required
                        value={histDate}
                        onChange={(e) => setHistDate(e.target.value)}
                        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Notes (Optional)
                    </label>
                    <input
                      type="text"
                      value={histNotes}
                      onChange={(e) => setHistNotes(e.target.value)}
                      placeholder="Voluntary whole blood donation"
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loggingDonation}
                    className="w-full py-2 rounded-lg bg-[#C62828] text-white text-xs font-semibold hover:bg-[#8E0000] cursor-pointer"
                  >
                    {loggingDonation ? 'Saving…' : 'Record Donation'}
                  </button>
                </form>
              )}

              <div className="bg-white rounded-xl border border-neutral-200 divide-y divide-neutral-200">
                {!activeDonor.donationHistory || activeDonor.donationHistory.length === 0 ? (
                  <p className="p-5 text-sm text-neutral-600">
                    No recorded donations yet. Log past or completed donations to track your
                    90-day eligibility window.
                  </p>
                ) : (
                  activeDonor.donationHistory.map((item) => (
                    <div key={item.id} className="p-4 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
                        <span className="font-semibold text-[#2E7D32]">
                          {item.units} unit donated
                        </span>
                        <span className="tabular-nums">{formatISTDateOnly(item.date)}</span>
                      </div>
                      <p className="text-sm font-semibold text-[#252525]">{item.hospitalName}</p>
                      <p className="text-xs text-neutral-600">
                        {item.city}
                        {item.notes ? ` · ${item.notes}` : ''}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {/* Notification Center (In-App, Email & Indian SMS History) */}
          <section id="notifications" className="space-y-4 scroll-mt-24">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-[#C62828]" aria-hidden="true" />
                <h2 className="font-display font-bold text-xl text-[#252525] tabular-nums">
                  Notification Center ({unreadCount} unread)
                </h2>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-xs font-semibold text-[#C62828] hover:underline cursor-pointer"
                >
                  Mark All Read
                </button>
              )}
            </div>

            <div className="bg-white rounded-xl border border-neutral-200 divide-y divide-neutral-200">
              {notifications.length === 0 ? (
                <p className="p-6 text-sm text-neutral-600">
                  In-app, email, and Indian SMS notifications appear here with IST timestamps.
                </p>
              ) : (
                notifications.map((ntf) => (
                  <div
                    key={ntf.id}
                    className={`p-4 space-y-1.5 transition-colors ${
                      !ntf.isRead ? 'bg-[#C62828]/[0.03]' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#252525]">
                        {ntf.channel === 'email' ? (
                          <Mail className="w-3.5 h-3.5 text-[#C62828]" />
                        ) : ntf.channel === 'sms' ? (
                          <Smartphone className="w-3.5 h-3.5 text-[#C62828]" />
                        ) : (
                          <Bell className="w-3.5 h-3.5 text-[#C62828]" />
                        )}
                        <span>
                          {ntf.channel === 'email'
                            ? 'Email'
                            : ntf.channel === 'sms'
                              ? 'Indian SMS'
                              : 'In-App'}
                        </span>
                        {!ntf.isRead && (
                          <span className="text-[#C62828] font-bold">· Unread</span>
                        )}
                      </span>
                      <span className="tabular-nums">{formatIST(ntf.createdAt)}</span>
                    </div>

                    <p className="text-sm font-semibold text-[#252525]">{ntf.subject}</p>
                    <p className="text-xs text-neutral-600 leading-relaxed">{ntf.message}</p>

                    <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-neutral-500">
                      <span>
                        {ntf.status} · {ntf.provider}
                      </span>
                      {!ntf.isRead && (
                        <button
                          type="button"
                          onClick={() => void handleMarkNotificationRead(ntf.id)}
                          className="inline-flex items-center gap-1 font-semibold text-[#C62828] hover:underline cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>Mark Read</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
