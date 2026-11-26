import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Edit3,
  Eye,
  Flag,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatIndianMobile, formatIST, formatISTDateOnly } from '../data/indiaLocations';
import type {
  AccountReport,
  AdminDashboardData,
  DonorProfile,
  RequestStatus,
  ResponseStatus,
  UserAccount,
  UserRole,
} from '../types/blood';

type AdminTab = 'overview' | 'users' | 'requests' | 'reports';

export function AdminDashboardPage() {
  const { isAuthenticated, user, apiFetch } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // User & Donor Filters
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [stateFilter, setStateFilter] = useState<string>('');
  const [cityFilter, setCityFilter] = useState<string>('');

  // Request Filter
  const [requestStatusFilter, setRequestStatusFilter] = useState<string>('');

  // Modals
  const [viewingDonor, setViewingDonor] = useState<DonorProfile | null>(null);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [editUserName, setEditUserName] = useState('');
  const [editUserPhone, setEditUserPhone] = useState('');
  const [editUserRole, setEditUserRole] = useState<UserRole>('donor');
  const [editUserOrg, setEditUserOrg] = useState('');
  const [savingAction, setSavingAction] = useState(false);

  // Report review state
  const [reviewingReport, setReviewingReport] = useState<AccountReport | null>(null);
  const [reportStatus, setReportStatus] = useState<AccountReport['status']>('Reviewed');
  const [reportAdminNotes, setReportAdminNotes] = useState('');

  const loadAdminOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await apiFetch<AdminDashboardData>('/api/admin/overview');
      setData(payload);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    if (isAuthenticated && user?.role === 'admin') {
      void loadAdminOverview();
    }
  }, [isAuthenticated, user?.role, loadAdminOverview]);

  const donorByUserId = useMemo(() => {
    const map = new Map<string, DonorProfile>();
    if (data?.donors) {
      for (const d of data.donors) {
        map.set(d.userId, d);
      }
    }
    return map;
  }, [data?.donors]);

  const availableStates = useMemo(() => {
    if (!data?.donors) return [];
    return Array.from(new Set(data.donors.map((d) => d.location.state))).sort();
  }, [data?.donors]);

  const availableCities = useMemo(() => {
    if (!data?.donors) return [];
    return Array.from(
      new Set(
        data.donors
          .filter((d) => !stateFilter || d.location.state === stateFilter)
          .map((d) => d.location.city)
      )
    ).sort();
  }, [data?.donors, stateFilter]);

  const filteredUsers = useMemo(() => {
    if (!data?.users) return [];
    return data.users.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      const dp = donorByUserId.get(u.id);
      if (stateFilter && dp?.location.state !== stateFilter) return false;
      if (cityFilter && dp?.location.city !== cityFilter) return false;
      if (userSearch.trim()) {
        const q = userSearch.trim().toLowerCase();
        const matches =
          u.fullName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.phone.includes(q) ||
          (u.organization || '').toLowerCase().includes(q) ||
          (dp?.location.city || '').toLowerCase().includes(q) ||
          (dp?.location.pincode || '').includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [data?.users, donorByUserId, roleFilter, stateFilter, cityFilter, userSearch]);

  const filteredRequests = useMemo(() => {
    if (!data?.requests) return [];
    return data.requests.filter((r) => {
      if (requestStatusFilter && r.status !== requestStatusFilter) return false;
      return true;
    });
  }, [data?.requests, requestStatusFilter]);

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  const handleToggleUserActive = async (target: UserAccount) => {
    setSavingAction(true);
    setError(null);
    try {
      await apiFetch(`/api/admin/users/${encodeURIComponent(target.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !target.isActive }),
      });
      setNotice(
        `${target.fullName} has been ${target.isActive ? 'deactivated' : 'reactivated'}.`
      );
      await loadAdminOverview();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingAction(false);
    }
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingAction(true);
    setError(null);
    try {
      await apiFetch(`/api/admin/users/${encodeURIComponent(editingUser.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: editUserName,
          phone: editUserPhone,
          role: editUserRole,
          organization: editUserOrg,
        }),
      });
      setEditingUser(null);
      setNotice('User account information updated.');
      await loadAdminOverview();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingAction(false);
    }
  };

  const handleUpdateRequestStatus = async (requestId: string, status: RequestStatus) => {
    setError(null);
    try {
      await apiFetch(`/api/requests/${encodeURIComponent(requestId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setNotice(`Request status updated to ${status}.`);
      await loadAdminOverview();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDeleteRequest = async (requestId: string) => {
    setSavingAction(true);
    setError(null);
    try {
      await apiFetch(`/api/admin/requests/${encodeURIComponent(requestId)}`, {
        method: 'DELETE',
      });
      setNotice('Fake/inappropriate blood request removed from platform.');
      await loadAdminOverview();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingAction(false);
    }
  };

  const handleUpdateResponseStatus = async (responseId: string, status: ResponseStatus) => {
    setError(null);
    try {
      await apiFetch(`/api/responses/${encodeURIComponent(responseId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setNotice(`Donor response updated to ${status}.`);
      await loadAdminOverview();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleUpdateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingReport) return;
    setSavingAction(true);
    setError(null);
    try {
      await apiFetch(`/api/admin/reports/${encodeURIComponent(reviewingReport.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: reportStatus, adminNotes: reportAdminNotes }),
      });
      setReviewingReport(null);
      setNotice('Report review saved.');
      await loadAdminOverview();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingAction(false);
    }
  };

  const maxBloodCount = Math.max(
    1,
    ...(data?.bloodGroupStats.map((b) => Math.max(b.donors, b.requests)) ?? [1])
  );

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-200 pb-6">
        <div>
          <p className="text-xs font-medium text-[#C62828]">
            Administrator Control Center · Asia/Kolkata (IST)
          </p>
          <h1 className="font-display font-extrabold text-3xl text-[#252525] tracking-tight mt-1">
            Blood Donor Finder – India Operations
          </h1>
          <p className="text-sm text-neutral-600 mt-0.5">
            Monitor nationwide donor supply, emergency requests, user accounts, and safety reports.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAdminOverview()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-neutral-300 bg-white text-sm font-semibold text-[#252525] hover:bg-neutral-50 cursor-pointer shrink-0"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Refresh Data</span>
        </button>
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

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 pb-3">
        {[
          { id: 'overview' as AdminTab, label: 'Overview & Analytics', icon: BarChart3 },
          {
            id: 'users' as AdminTab,
            label: `Users & Donors (${data?.stats.totalUsers ?? 0})`,
            icon: Users,
          },
          {
            id: 'requests' as AdminTab,
            label: `Blood Requests (${data?.stats.totalRequests ?? 0})`,
            icon: AlertTriangle,
          },
          {
            id: 'reports' as AdminTab,
            label: `Reported Accounts (${data?.stats.pendingReports ?? 0} pending)`,
            icon: Flag,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#C62828] text-white'
                  : 'bg-white border border-neutral-200 text-[#252525] hover:bg-neutral-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {loading || !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-28 rounded-xl border border-neutral-200 bg-white animate-pulse" />
          ))}
        </div>
      ) : tab === 'overview' ? (
        <div className="space-y-8">
          {/* Primary KPI Grid */}
          <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Registered Users', value: data.stats.totalUsers, accent: 'text-[#252525]' },
              { label: 'Total Registered Donors', value: data.stats.totalDonors, accent: 'text-[#252525]' },
              { label: 'Available Donors', value: data.stats.availableDonors, accent: 'text-[#2E7D32]' },
              { label: 'Unavailable / Cooldown', value: data.stats.unavailableDonors, accent: 'text-neutral-600' },
              { label: 'Total Blood Requests', value: data.stats.totalRequests, accent: 'text-[#252525]' },
              { label: 'Pending (Open)', value: data.stats.pendingRequests, accent: 'text-[#D32F2F]' },
              { label: 'Accepted (Partial)', value: data.stats.acceptedRequests, accent: 'text-[#C62828]' },
              { label: 'Fulfilled Requests', value: data.stats.fulfilledRequests, accent: 'text-[#2E7D32]' },
              { label: 'Cancelled / Closed', value: data.stats.cancelledRequests, accent: 'text-neutral-600' },
              { label: 'Pending Safety Reports', value: data.stats.pendingReports, accent: 'text-[#D32F2F]' },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-white rounded-xl border border-neutral-200 p-4 space-y-1"
              >
                <p className="text-xs font-medium text-neutral-500">{kpi.label}</p>
                <p className={`font-display font-extrabold text-2xl tabular-nums ${kpi.accent}`}>
                  {kpi.value}
                </p>
              </div>
            ))}
          </section>

          {/* Charts: Blood Group Supply vs Demand + Emergency Urgency Breakdown */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white rounded-xl border border-neutral-200 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-bold text-lg text-[#252525]">
                    Blood Group Supply &amp; Request Statistics
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Registered donors vs emergency requests across India
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs text-neutral-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#C62828]" />
                    Donors
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#252525]" />
                    Requests
                  </span>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                {data.bloodGroupStats.map((item) => (
                  <div key={item.bloodGroup} className="grid grid-cols-12 items-center gap-3 text-xs">
                    <span className="col-span-2 font-display font-bold text-sm text-[#252525]">
                      {item.bloodGroup}
                    </span>
                    <div className="col-span-7 space-y-1">
                      <div className="h-2.5 bg-neutral-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#C62828] rounded-full"
                          style={{
                            width: `${Math.round((item.donors / maxBloodCount) * 100)}%`,
                          }}
                        />
                      </div>
                      <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#252525] rounded-full"
                          style={{
                            width: `${Math.round((item.requests / maxBloodCount) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                    <span className="col-span-3 text-right font-mono tabular-nums text-neutral-600">
                      {item.donors}d ({item.availableDonors} av) · {item.requests}r
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Emergency Request Priority & Activity Overview */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white rounded-xl border border-neutral-200 p-6 space-y-4">
                <h2 className="font-display font-bold text-lg text-[#252525]">
                  Emergency Priority Breakdown
                </h2>
                <div className="divide-y divide-neutral-200 text-sm">
                  {(['Critical', 'Urgent', 'Standard'] as const).map((lvl) => (
                    <div key={lvl} className="py-2.5 flex items-center justify-between">
                      <span className="font-medium text-[#252525]">{lvl} Priority</span>
                      <span className="font-mono font-bold tabular-nums text-[#252525]">
                        {data.urgencyStats[lvl] ?? 0} requests
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-neutral-200 p-6 space-y-3">
                <h2 className="font-display font-bold text-lg text-[#252525] flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#C62828]" />
                  <span>Recent Activity Overview</span>
                </h2>
                <div className="divide-y divide-neutral-200 max-h-64 overflow-y-auto">
                  {data.recentActivity.slice(0, 6).map((act) => (
                    <div key={act.id} className="py-2.5 space-y-0.5">
                      <p className="text-xs font-semibold text-[#252525]">{act.subject}</p>
                      <p className="text-[11px] text-neutral-500 tabular-nums">
                        {act.channel.toUpperCase()} · {act.status} · {formatIST(act.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* State-wise & City-wise Statistics */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-neutral-200 p-6 space-y-4">
              <h2 className="font-display font-bold text-lg text-[#252525]">
                State &amp; UT Donor Statistics
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-neutral-200 text-neutral-500">
                    <tr>
                      <th className="py-2 font-semibold">State / UT</th>
                      <th className="py-2 font-semibold text-right">Donors</th>
                      <th className="py-2 font-semibold text-right">Requests</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {data.stateStats.slice(0, 10).map((st) => (
                      <tr key={st.state}>
                        <td className="py-2.5 font-medium text-[#252525]">{st.state}</td>
                        <td className="py-2.5 text-right font-mono tabular-nums">{st.donors}</td>
                        <td className="py-2.5 text-right font-mono tabular-nums">{st.requests}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-neutral-200 p-6 space-y-4">
              <h2 className="font-display font-bold text-lg text-[#252525]">
                City-wise Donor &amp; Request Statistics
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-neutral-200 text-neutral-500">
                    <tr>
                      <th className="py-2 font-semibold">Indian City</th>
                      <th className="py-2 font-semibold">State</th>
                      <th className="py-2 font-semibold text-right">Donors</th>
                      <th className="py-2 font-semibold text-right">Requests</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {data.cityStats.slice(0, 10).map((ct) => (
                      <tr key={`${ct.city}-${ct.state}`}>
                        <td className="py-2.5 font-medium text-[#252525]">{ct.city}</td>
                        <td className="py-2.5 text-neutral-600">{ct.state}</td>
                        <td className="py-2.5 text-right font-mono tabular-nums">{ct.donors}</td>
                        <td className="py-2.5 text-right font-mono tabular-nums">{ct.requests}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Recent Registrations & Recent Blood Requests */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-neutral-200 p-6 space-y-4">
              <h2 className="font-display font-bold text-lg text-[#252525]">
                Recent Registrations
              </h2>
              <div className="divide-y divide-neutral-200">
                {data.recentUsers.map((u) => (
                  <div key={u.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-[#252525]">
                        {u.fullName} · {u.role}
                      </p>
                      <p className="text-neutral-500 tabular-nums">
                        {u.email} · {formatIndianMobile(u.phone)}
                      </p>
                    </div>
                    <span className="text-neutral-500 tabular-nums shrink-0">
                      {formatISTDateOnly(u.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-neutral-200 p-6 space-y-4">
              <h2 className="font-display font-bold text-lg text-[#252525]">
                Recent Blood Requests
              </h2>
              <div className="divide-y divide-neutral-200">
                {data.recentRequests.map((r) => (
                  <div key={r.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-[#252525]">
                        {r.bloodGroup} · {r.patientName} ({r.unitsFulfilled}/{r.unitsRequired}u)
                      </p>
                      <p className="text-neutral-500">
                        {r.hospitalName}, {r.location.city}
                      </p>
                    </div>
                    <span className="font-semibold text-[#C62828] shrink-0">{r.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      ) : tab === 'users' ? (
        <section className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white rounded-xl border border-neutral-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name, email, +91, city, PIN..."
                className="w-full rounded-lg border border-neutral-300 pl-9 pr-3 py-2 text-xs"
              />
            </div>

            <select
              aria-label="Filter users by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-lg border border-neutral-300 px-3 py-2 text-xs bg-white"
            >
              <option value="">All Roles</option>
              <option value="donor">Donor</option>
              <option value="requester">Requester</option>
              <option value="hospital">Hospital Coordinator</option>
              <option value="admin">Admin</option>
            </select>

            <select
              aria-label="Filter by Indian state"
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setCityFilter('');
              }}
              className="rounded-lg border border-neutral-300 px-3 py-2 text-xs bg-white"
            >
              <option value="">All States / UTs</option>
              {availableStates.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by Indian city"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="rounded-lg border border-neutral-300 px-3 py-2 text-xs bg-white"
            >
              <option value="">All Cities</option>
              {availableCities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Users Table */}
          <div className="bg-white rounded-xl border border-neutral-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 bg-[#F8F9FA] text-neutral-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Mobile (+91)</th>
                  <th className="px-4 py-3 font-semibold">Donor / Indian Location</th>
                  <th className="px-4 py-3 font-semibold">Account Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {filteredUsers.map((u) => {
                  const dp = donorByUserId.get(u.id);
                  return (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#252525]">{u.fullName}</p>
                        <p className="text-neutral-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3 capitalize font-medium text-[#252525]">{u.role}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-neutral-700">
                        {formatIndianMobile(u.phone)}
                      </td>
                      <td className="px-4 py-3 text-neutral-700">
                        {dp ? (
                          <span>
                            <strong className="text-[#C62828]">{dp.bloodGroup}</strong> ·{' '}
                            {dp.location.city}, {dp.location.state} ({dp.location.pincode}) ·{' '}
                            {dp.isAvailable ? 'Available' : 'Cooldown'}
                          </span>
                        ) : u.organization ? (
                          <span>{u.organization}</span>
                        ) : (
                          <span className="text-neutral-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-semibold ${
                            u.isActive ? 'text-[#2E7D32]' : 'text-[#D32F2F]'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        {dp && (
                          <button
                            type="button"
                            onClick={() => setViewingDonor(dp)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-300 text-neutral-700 hover:bg-neutral-50 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Donor</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingUser(u);
                            setEditUserName(u.fullName);
                            setEditUserPhone(u.phone);
                            setEditUserRole(u.role);
                            setEditUserOrg(u.organization || '');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-300 text-neutral-700 hover:bg-neutral-50 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        {u.id !== user.id && (
                          <button
                            type="button"
                            disabled={savingAction}
                            onClick={() => void handleToggleUserActive(u)}
                            className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                              u.isActive
                                ? 'border border-[#D32F2F]/40 text-[#D32F2F] hover:bg-[#D32F2F]/5'
                                : 'border border-[#2E7D32]/40 text-[#2E7D32] hover:bg-[#2E7D32]/5'
                            }`}
                          >
                            {u.isActive ? 'Deactivate' : 'Reactivate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : tab === 'requests' ? (
        <section className="space-y-4">
          <div className="bg-white rounded-xl border border-neutral-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold text-neutral-700">
              Monitor all emergency blood requests, verify fulfillment, manage donor responses, or
              remove fake requests.
            </p>
            <select
              aria-label="Filter requests by status"
              value={requestStatusFilter}
              onChange={(e) => setRequestStatusFilter(e.target.value)}
              className="rounded-lg border border-neutral-300 px-3 py-2 text-xs bg-white"
            >
              <option value="">All Statuses</option>
              <option value="Open">Open</option>
              <option value="Partially Fulfilled">Partially Fulfilled</option>
              <option value="Fulfilled">Fulfilled</option>
              <option value="Closed">Closed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div className="space-y-4">
            {filteredRequests.map((req) => (
              <article
                key={req.id}
                className="bg-white rounded-xl border border-neutral-200 p-5 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-neutral-500 tabular-nums">
                      {req.urgency} · {req.bloodGroup} · {req.unitsFulfilled}/{req.unitsRequired}{' '}
                      units · Posted {formatIST(req.createdAt)}
                    </p>
                    <h3 className="font-display font-bold text-base text-[#252525]">
                      Patient: {req.patientName} — {req.hospitalName}
                    </h3>
                    <p className="text-xs text-neutral-600 tabular-nums">
                      {req.location.area}, {req.location.city}, {req.location.state} (PIN{' '}
                      {req.location.pincode}) · Coordinator: {req.contactName} (
                      {formatIndianMobile(req.contactPhone)})
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`Admin status for ${req.patientName}`}
                      value={req.status}
                      onChange={(e) =>
                        void handleUpdateRequestStatus(req.id, e.target.value as RequestStatus)
                      }
                      className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold bg-white"
                    >
                      <option value="Open">Open</option>
                      <option value="Partially Fulfilled">Partially Fulfilled</option>
                      <option value="Fulfilled">Fulfilled</option>
                      <option value="Closed">Closed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                    <button
                      type="button"
                      disabled={savingAction}
                      onClick={() => void handleDeleteRequest(req.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D32F2F]/40 text-xs font-semibold text-[#D32F2F] hover:bg-[#D32F2F]/5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>

                {req.responses.length > 0 && (
                  <div className="pt-3 border-t border-neutral-200 divide-y divide-neutral-200">
                    <p className="text-xs font-semibold text-neutral-700 pb-1.5">
                      Donor Responses ({req.responses.length})
                    </p>
                    {req.responses.map((resp) => (
                      <div
                        key={resp.id}
                        className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-[#252525]">
                            {resp.donorName} ({resp.donorBloodGroup}) · {resp.donorCity}
                          </span>{' '}
                          <span className="text-neutral-500 font-mono tabular-nums">
                            {formatIndianMobile(resp.donorPhone)} · ETA {resp.etaMinutes}m
                          </span>
                        </div>
                        <select
                          aria-label={`Manage response for ${resp.donorName}`}
                          value={resp.status}
                          onChange={(e) =>
                            void handleUpdateResponseStatus(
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
        </section>
      ) : (
        <section className="space-y-4">
          <div className="bg-white rounded-xl border border-neutral-200 divide-y divide-neutral-200">
            {data.reports.length === 0 ? (
              <p className="p-8 text-sm text-neutral-600 text-center">
                No reported accounts or blood requests in the moderation queue.
              </p>
            ) : (
              data.reports.map((rep) => (
                <div
                  key={rep.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="text-xs text-neutral-500 tabular-nums">
                      <span className="font-semibold text-[#D32F2F] uppercase">
                        {rep.targetType}
                      </span>{' '}
                      · Status: <strong className="text-[#252525]">{rep.status}</strong> · Reported
                      by {rep.reporterName} · {formatIST(rep.createdAt)}
                    </p>
                    <h3 className="font-display font-bold text-base text-[#252525]">
                      Target: {rep.targetLabel}
                    </h3>
                    <p className="text-sm text-neutral-700">Reason: {rep.reason}</p>
                    {rep.adminNotes && (
                      <p className="text-xs text-neutral-500">Admin notes: {rep.adminNotes}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setReviewingReport(rep);
                        setReportStatus(rep.status === 'Pending' ? 'Reviewed' : rep.status);
                        setReportAdminNotes(rep.adminNotes || '');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-[#252525] hover:bg-neutral-50 cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 text-[#C62828]" />
                      <span>Review</span>
                    </button>
                    {rep.targetType === 'request' && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteRequest(rep.targetId)}
                        className="px-3.5 py-2 rounded-lg border border-[#D32F2F]/40 text-xs font-semibold text-[#D32F2F] hover:bg-[#D32F2F]/5 cursor-pointer"
                      >
                        Delete Request
                      </button>
                    )}
                    {(rep.targetType === 'donor' || rep.targetType === 'user') && (
                      <button
                        type="button"
                        disabled={savingAction}
                        onClick={async () => {
                          const targetUser = data.users.find(
                            (u) =>
                              u.id === rep.targetId ||
                              donorByUserId.get(u.id)?.id === rep.targetId
                          );
                          if (targetUser && targetUser.id !== user.id) {
                            await handleToggleUserActive(targetUser);
                          }
                        }}
                        className="px-3.5 py-2 rounded-lg border border-[#D32F2F]/40 text-xs font-semibold text-[#D32F2F] hover:bg-[#D32F2F]/5 cursor-pointer"
                      >
                        Toggle Account Status
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* View Donor Profile Modal */}
      {viewingDonor && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-xl border border-neutral-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-200 pb-3">
              <div>
                <h2 className="font-display font-bold text-lg text-[#252525]">
                  {viewingDonor.fullName} ({viewingDonor.bloodGroup})
                </h2>
                <p className="text-xs text-neutral-600">
                  {viewingDonor.isAvailable ? 'Available' : 'In Cooldown'} · {viewingDonor.age} yrs ·{' '}
                  {viewingDonor.weightKg} kg
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingDonor(null)}
                aria-label="Close donor modal"
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs text-neutral-700">
              <p>
                <strong>Mobile:</strong>{' '}
                <span className="font-mono tabular-nums">
                  {viewingDonor.phone ? formatIndianMobile(viewingDonor.phone) : 'N/A'}
                </span>
              </p>
              <p>
                <strong>Email:</strong> {viewingDonor.email || 'N/A'}
              </p>
              <p>
                <strong>Indian Address:</strong> {viewingDonor.location.address},{' '}
                {viewingDonor.location.area}, {viewingDonor.location.city},{' '}
                {viewingDonor.location.district}, {viewingDonor.location.state} –{' '}
                <span className="font-mono tabular-nums">{viewingDonor.location.pincode}</span>
              </p>
              <p>
                <strong>Total Donations:</strong> {viewingDonor.totalDonations} ·{' '}
                <strong>Last Donation:</strong> {formatISTDateOnly(viewingDonor.lastDonationDate)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-xl border border-neutral-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-display font-bold text-lg text-[#252525]">
                Edit User ({editingUser.email})
              </h2>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                aria-label="Close edit modal"
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveUserEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editUserName}
                  onChange={(e) => setEditUserName(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Indian Mobile (+91)
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={editUserPhone}
                  onChange={(e) => setEditUserPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Role</label>
                <select
                  value={editUserRole}
                  onChange={(e) => setEditUserRole(e.target.value as UserRole)}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="donor">Donor</option>
                  <option value="requester">Requester</option>
                  <option value="hospital">Hospital Coordinator</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Organization (Optional)
                </label>
                <input
                  type="text"
                  value={editUserOrg}
                  onChange={(e) => setEditUserOrg(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingAction}
                className="w-full py-2.5 rounded-lg bg-[#C62828] text-white text-sm font-semibold hover:bg-[#8E0000] cursor-pointer"
              >
                {savingAction ? 'Saving…' : 'Save User Changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Review Report Modal */}
      {reviewingReport && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-xl border border-neutral-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-display font-bold text-lg text-[#252525]">
                Review Safety Report
              </h2>
              <button
                type="button"
                onClick={() => setReviewingReport(null)}
                aria-label="Close review modal"
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-neutral-600">
              Target: <strong>{reviewingReport.targetLabel}</strong> — {reviewingReport.reason}
            </p>
            <form onSubmit={handleUpdateReport} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Resolution Status
                </label>
                <select
                  value={reportStatus}
                  onChange={(e) => setReportStatus(e.target.value as AccountReport['status'])}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="Pending">Pending</option>
                  <option value="Reviewed">Reviewed</option>
                  <option value="Action Taken">Action Taken</option>
                  <option value="Dismissed">Dismissed</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Administrator Notes
                </label>
                <textarea
                  rows={3}
                  value={reportAdminNotes}
                  onChange={(e) => setReportAdminNotes(e.target.value)}
                  placeholder="Document verification outcome or action taken..."
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingAction}
                className="w-full py-2.5 rounded-lg bg-[#C62828] text-white text-sm font-semibold hover:bg-[#8E0000] cursor-pointer"
              >
                {savingAction ? 'Saving…' : 'Update Report Status'}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
