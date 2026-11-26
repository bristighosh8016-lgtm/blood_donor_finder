import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flag,
  Hospital,
  MapPin,
  Plus,
  X,
} from 'lucide-react';
import { IndiaLocationSelector } from '../components/IndiaLocationSelector';
import { useAuth } from '../context/AuthContext';
import {
  DEFAULT_DEMO_LOCATION,
  formatIndianMobile,
  formatIST,
  isValidIndianMobile,
  isValidIndianPin,
  lookupCoordinates,
} from '../data/indiaLocations';
import {
  BLOOD_GROUPS,
  type BloodGroup,
  type BloodRequest,
  type IndianLocation,
  type UrgencyLevel,
} from '../types/blood';

export function EmergencyRequestsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated, user, apiFetch, refreshNotifications } = useAuth();

  const prefillGroup = searchParams.get('bloodGroup') as BloodGroup | null;
  const prefillState = searchParams.get('state') || DEFAULT_DEMO_LOCATION.state;
  const prefillDistrict = searchParams.get('district') || DEFAULT_DEMO_LOCATION.district;
  const prefillCity = searchParams.get('city') || DEFAULT_DEMO_LOCATION.city;
  const prefillArea = searchParams.get('area') || DEFAULT_DEMO_LOCATION.area;
  const prefillPin = searchParams.get('pincode') || DEFAULT_DEMO_LOCATION.pincode;

  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterGroup, setFilterGroup] = useState('');
  const [filterUrgency, setFilterUrgency] = useState('');
  const [filterCity, setFilterCity] = useState('');

  // Create Emergency Request modal/drawer
  const [showCreate, setShowCreate] = useState(searchParams.get('create') === 'true');
  const [patientName, setPatientName] = useState('');
  const [contactName, setContactName] = useState(user?.fullName || '');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(
    prefillGroup && BLOOD_GROUPS.includes(prefillGroup) ? prefillGroup : 'O+'
  );
  const [unitsRequired, setUnitsRequired] = useState(2);
  const [urgency, setUrgency] = useState<UrgencyLevel>('Critical');
  const [hospitalName, setHospitalName] = useState('The Mission Hospital, Durgapur');
  const [hospitalAddress, setHospitalAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [reqLocation, setReqLocation] = useState<Partial<IndianLocation>>(() => {
    const coords = lookupCoordinates(prefillState, prefillDistrict, prefillCity, prefillArea, prefillPin);
    return {
      country: 'India',
      state: prefillState,
      district: prefillDistrict,
      city: prefillCity,
      area: prefillArea,
      pincode: prefillPin,
      lat: coords.lat,
      lng: coords.lng,
    };
  });
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Pledge modal
  const [pledgingRequest, setPledgingRequest] = useState<BloodRequest | null>(null);
  const [etaMinutes, setEtaMinutes] = useState(30);
  const [pledgeMessage, setPledgeMessage] = useState('');
  const [pledgeError, setPledgeError] = useState<string | null>(null);
  const [pledging, setPledging] = useState(false);

  // Report request modal
  const [reportingRequest, setReportingRequest] = useState<BloodRequest | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportResult, setReportResult] = useState<string | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterGroup) params.set('bloodGroup', filterGroup);
      if (filterUrgency) params.set('urgency', filterUrgency);
      if (filterCity.trim()) params.set('city', filterCity.trim());
      const res = await fetch(`/api/requests?${params.toString()}`);
      const data = (await res.json()) as { requests: BloodRequest[] };
      setRequests(data.requests || []);
    } finally {
      setLoading(false);
    }
  }, [filterGroup, filterUrgency, filterCity]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  useEffect(() => {
    if (user) {
      if (!contactName) setContactName(user.fullName);
      if (!contactPhone) setContactPhone(user.phone);
      if (!contactEmail) setContactEmail(user.email);
    }
  }, [user, contactName, contactPhone, contactEmail]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setCreateSuccess(null);

    if (!isValidIndianMobile(contactPhone)) {
      setCreateError('Enter a valid 10-digit Indian mobile number (+91).');
      return;
    }
    if (!reqLocation.state || !reqLocation.district || !reqLocation.city || !reqLocation.area) {
      setCreateError('Please select State, District, City, and Area.');
      return;
    }
    if (!reqLocation.pincode || !isValidIndianPin(reqLocation.pincode)) {
      setCreateError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiFetch<{ request: BloodRequest; notifiedDonorsCount: number }>(
        '/api/requests',
        {
          method: 'POST',
          body: JSON.stringify({
            patientName,
            contactName,
            contactPhone,
            contactEmail,
            bloodGroup,
            unitsRequired,
            urgency,
            hospitalName,
            hospitalAddress,
            notes,
            location: reqLocation,
          }),
        }
      );

      setCreateSuccess(
        `Emergency request published. ${data.notifiedDonorsCount} compatible donor(s) in ${reqLocation.city} received in-app alerts.`
      );
      setPatientName('');
      setHospitalAddress('');
      setNotes('');
      setShowCreate(false);
      setSearchParams({});
      await loadRequests();
      await refreshNotifications();
    } catch (err) {
      setCreateError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePledgeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pledgingRequest) return;
    setPledgeError(null);
    setPledging(true);
    try {
      await apiFetch(`/api/requests/${encodeURIComponent(pledgingRequest.id)}/respond`, {
        method: 'POST',
        body: JSON.stringify({ etaMinutes, message: pledgeMessage }),
      });
      setPledgingRequest(null);
      setPledgeMessage('');
      await loadRequests();
      await refreshNotifications();
    } catch (err) {
      setPledgeError((err as Error).message);
    } finally {
      setPledging(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingRequest) return;
    setReportSubmitting(true);
    setReportError(null);
    try {
      await apiFetch('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          targetType: 'request',
          targetId: reportingRequest.id,
          targetLabel: `${reportingRequest.bloodGroup} for ${reportingRequest.patientName} (${reportingRequest.hospitalName})`,
          reason: reportReason,
        }),
      });
      setReportResult('Request flagged for administrator review.');
      setReportReason('');
    } catch (err) {
      setReportError((err as Error).message);
    } finally {
      setReportSubmitting(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-3xl text-[#252525] tracking-tight">
            Emergency Blood Requests (India)
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-neutral-600">
            Track live urgent requirements at Indian hospitals and pledge to donate safely.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((prev) => !prev)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D32F2F] text-white text-sm font-semibold hover:bg-[#8E0000] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{showCreate ? 'Close Request Form' : 'Submit Emergency Request'}</span>
        </button>
      </div>

      {createSuccess && (
        <div className="p-4 rounded-xl bg-[#2E7D32]/10 border border-[#2E7D32]/25 text-sm text-[#2E7D32] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{createSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setCreateSuccess(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Submit Emergency Blood Request Panel */}
      {showCreate && (
        <section className="bg-white rounded-xl border border-neutral-200 p-6 space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-neutral-200 pb-4">
            <div>
              <h2 className="font-display font-bold text-xl text-[#252525]">
                Submit Emergency Blood Request
              </h2>
              <p className="text-xs text-neutral-600 mt-1">
                Alerts are automatically dispatched to compatible donors in the target Indian city.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              aria-label="Close form"
              className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {createError && (
            <div className="p-3.5 rounded-lg bg-[#D32F2F]/10 border border-[#D32F2F]/25 text-sm text-[#D32F2F]">
              {createError}
            </div>
          )}

          <form onSubmit={handleCreateSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Patient Full Name
                </label>
                <input
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Patient name"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Blood Group Needed
                </label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm bg-white focus:border-[#C62828] focus:outline-none"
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
                  Units Required (1–20)
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={unitsRequired}
                  onChange={(e) => setUnitsRequired(Number(e.target.value))}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm tabular-nums focus:border-[#C62828] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Urgency Priority
                </label>
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm bg-white focus:border-[#C62828] focus:outline-none"
                >
                  <option value="Critical">Critical (Within 4–6 hours)</option>
                  <option value="Urgent">Urgent (Within 24 hours)</option>
                  <option value="Standard">Standard (Scheduled procedure)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Hospital / Blood Bank Name (India)
                </label>
                <input
                  type="text"
                  required
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  placeholder="e.g. The Mission Hospital, Durgapur"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Hospital Address / Wing
                </label>
                <input
                  type="text"
                  value={hospitalAddress}
                  onChange={(e) => setHospitalAddress(e.target.value)}
                  placeholder="e.g. Sector 2C, Immon Kalyan Sarani"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Attendant / Coordinator Name
                </label>
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Contact person"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Indian Mobile Number (+91)
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-neutral-300 bg-neutral-100 text-sm font-mono text-neutral-700">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9832145670"
                    className="w-full rounded-r-lg border border-neutral-300 px-3 py-2.5 text-sm font-mono tabular-nums focus:border-[#C62828] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Contact Email
                </label>
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="family@example.in"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-200">
              <h3 className="text-xs font-semibold text-neutral-700 mb-3">
                Hospital Location in India
              </h3>
              <IndiaLocationSelector value={reqLocation} onChange={setReqLocation} />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Ward / Blood Bank Instructions (Optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Mention blood bank counter number, cross-match slip instructions, or visiting hours..."
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-5 py-2.5 rounded-lg border border-neutral-300 text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-lg bg-[#D32F2F] text-white text-sm font-semibold hover:bg-[#8E0000] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Publishing Request…' : 'Publish Emergency Request'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Filter Bar */}
      <section className="bg-white rounded-xl border border-neutral-200 p-4 flex flex-wrap items-center gap-4">
        <select
          aria-label="Filter by blood group"
          value={filterGroup}
          onChange={(e) => setFilterGroup(e.target.value)}
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">All Blood Groups</option>
          {BLOOD_GROUPS.map((bg) => (
            <option key={bg} value={bg}>
              {bg}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by urgency"
          value={filterUrgency}
          onChange={(e) => setFilterUrgency(e.target.value)}
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">All Priorities</option>
          <option value="Critical">Critical</option>
          <option value="Urgent">Urgent</option>
          <option value="Standard">Standard</option>
        </select>

        <input
          type="text"
          value={filterCity}
          onChange={(e) => setFilterCity(e.target.value)}
          placeholder="Filter by Indian city (e.g. Durgapur, Delhi)..."
          className="flex-1 min-w-[220px] rounded-lg border border-neutral-300 px-3 py-2 text-sm"
        />

        {(filterGroup || filterUrgency || filterCity) && (
          <button
            type="button"
            onClick={() => {
              setFilterGroup('');
              setFilterUrgency('');
              setFilterCity('');
            }}
            className="text-xs font-semibold text-[#C62828] hover:underline cursor-pointer"
          >
            Reset Filters
          </button>
        )}
      </section>

      {/* Requests Grid */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-36 rounded-xl border border-neutral-200 bg-white animate-pulse" />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white rounded-xl border border-neutral-200 p-10 text-center space-y-3">
          <p className="font-display font-bold text-lg text-[#252525]">
            No blood requests match these filters
          </p>
          <p className="text-sm text-neutral-600">
            Clear your filters or submit a new emergency blood request.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const isClosed =
              req.status === 'Fulfilled' || req.status === 'Closed' || req.status === 'Cancelled';
            return (
              <article
                key={req.id}
                className="bg-white rounded-xl border border-neutral-200 p-6 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          req.urgency === 'Critical' ? 'text-[#D32F2F]' : 'text-[#252525]'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{req.urgency}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          req.status === 'Fulfilled'
                            ? 'text-[#2E7D32]'
                            : req.status === 'Cancelled'
                              ? 'text-[#D32F2F]'
                              : 'text-[#252525]'
                        }`}
                      >
                        {req.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
                        <span>Posted {formatIST(req.createdAt)}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-3.5">
                      <span className="w-12 h-12 rounded-lg bg-[#D32F2F]/10 text-[#D32F2F] font-display font-extrabold text-xl flex items-center justify-center shrink-0">
                        {req.bloodGroup}
                      </span>
                      <div>
                        <h2 className="font-display font-bold text-xl text-[#252525]">
                          Patient: {req.patientName}
                        </h2>
                        <p className="text-sm text-neutral-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="inline-flex items-center gap-1">
                            <Hospital className="w-4 h-4 text-[#C62828]" aria-hidden="true" />
                            <span>{req.hospitalName}</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-4 h-4 text-neutral-400" aria-hidden="true" />
                            <span>
                              {req.location.area}, {req.location.city}, {req.location.state} –{' '}
                              <span className="font-mono tabular-nums">{req.location.pincode}</span>
                            </span>
                          </span>
                        </p>
                      </div>
                    </div>

                    {req.notes && (
                      <p className="text-sm text-neutral-700 leading-relaxed pt-1">{req.notes}</p>
                    )}

                    <p className="text-xs text-neutral-500">
                      Coordinator: {req.contactName} ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatIndianMobile(req.contactPhone)}
                      </span>{' '}
                      · Required before {formatIST(req.requiredBy)}
                    </p>
                  </div>

                  <div className="flex lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0 pt-2 lg:pt-0">
                    <div className="text-left lg:text-right">
                      <p className="text-xs text-neutral-500">Fulfillment Progress</p>
                      <p className="font-display font-bold text-2xl text-[#252525] tabular-nums">
                        {req.unitsFulfilled} / {req.unitsRequired}{' '}
                        <span className="text-sm font-normal text-neutral-500">units</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {!isClosed ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPledgingRequest(req);
                            setPledgeError(null);
                          }}
                          className="px-5 py-2.5 rounded-lg bg-[#C62828] text-white text-sm font-semibold hover:bg-[#8E0000] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Pledge to Donate
                        </button>
                      ) : (
                        <span
                          className={`text-xs font-semibold inline-flex items-center gap-1 ${
                            req.status === 'Cancelled' ? 'text-[#D32F2F]' : 'text-[#2E7D32]'
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{req.status}</span>
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setReportingRequest(req);
                          setReportReason('');
                          setReportResult(null);
                          setReportError(null);
                        }}
                        title="Report fake or inappropriate request"
                        className="p-2 rounded-lg text-neutral-400 hover:text-[#D32F2F] hover:bg-neutral-50 cursor-pointer"
                      >
                        <Flag className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {req.responses.length > 0 && (
                  <div className="pt-4 border-t border-neutral-200">
                    <p className="text-xs font-semibold text-neutral-700 mb-2">
                      Donor Responses ({req.responses.length})
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {req.responses.map((resp) => (
                        <div
                          key={resp.id}
                          className="px-3.5 py-2.5 rounded-lg bg-[#F8F9FA] border border-neutral-200 text-xs flex items-center justify-between gap-2"
                        >
                          <div>
                            <p className="font-semibold text-[#252525]">
                              {resp.donorName} ({resp.donorBloodGroup}) · {resp.donorCity}
                            </p>
                            <p className="text-neutral-600 mt-0.5">{resp.message}</p>
                          </div>
                          <span className="font-mono text-[#2E7D32] font-semibold tabular-nums shrink-0">
                            ETA {resp.etaMinutes}m
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Pledge Modal */}
      {pledgingRequest && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-xl border border-neutral-200 max-w-md w-full p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display font-bold text-lg text-[#252525]">
                  Pledge {pledgingRequest.bloodGroup} Donation
                </h2>
                <p className="text-xs text-neutral-600 mt-0.5">
                  {pledgingRequest.hospitalName}, {pledgingRequest.location.city}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPledgingRequest(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!isAuthenticated ? (
              <div className="space-y-4">
                <p className="text-sm text-neutral-700">
                  Please sign in or register as a donor so the hospital coordinator receives your
                  verified +91 contact details and ETA.
                </p>
                <div className="flex items-center gap-3">
                  <Link
                    to="/login"
                    className="flex-1 text-center py-2.5 px-4 rounded-lg bg-[#C62828] text-white text-sm font-semibold"
                  >
                    Login
                  </Link>
                  <Link
                    to="/become-a-donor"
                    className="flex-1 text-center py-2.5 px-4 rounded-lg border border-neutral-300 text-sm font-semibold text-[#252525]"
                  >
                    Become a Donor
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handlePledgeSubmit} className="space-y-4">
                {pledgeError && (
                  <p className="p-3 rounded-lg bg-[#D32F2F]/10 text-xs text-[#D32F2F]">
                    {pledgeError}
                  </p>
                )}

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Estimated Arrival Time (minutes)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={360}
                    required
                    value={etaMinutes}
                    onChange={(e) => setEtaMinutes(Number(e.target.value))}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Note to Coordinator
                  </label>
                  <textarea
                    rows={3}
                    value={pledgeMessage}
                    onChange={(e) => setPledgeMessage(e.target.value)}
                    placeholder="e.g. Leaving from City Centre now, carrying ID proof."
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={pledging}
                  className="w-full py-2.5 rounded-lg bg-[#C62828] text-white text-sm font-semibold hover:bg-[#8E0000] disabled:opacity-60 cursor-pointer"
                >
                  {pledging ? 'Confirming Pledge…' : 'Confirm Donation Pledge'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Report Blood Request Modal */}
      {reportingRequest && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-xl border border-neutral-200 max-w-md w-full p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display font-bold text-lg text-[#252525]">
                  Report Blood Request
                </h2>
                <p className="text-xs text-neutral-600 mt-0.5">
                  {reportingRequest.bloodGroup} for {reportingRequest.patientName} ·{' '}
                  {reportingRequest.hospitalName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportingRequest(null)}
                aria-label="Close report modal"
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!isAuthenticated ? (
              <div className="space-y-4">
                <p className="text-sm text-neutral-700">
                  Please sign in to report a fake or suspicious blood request.
                </p>
                <Link
                  to="/login"
                  className="block w-full text-center py-2.5 rounded-lg bg-[#C62828] text-white text-sm font-semibold"
                >
                  Sign In
                </Link>
              </div>
            ) : reportResult ? (
              <div className="space-y-4">
                <p className="p-3.5 rounded-lg bg-[#2E7D32]/10 text-xs font-medium text-[#2E7D32]">
                  {reportResult}
                </p>
                <button
                  type="button"
                  onClick={() => setReportingRequest(null)}
                  className="w-full py-2.5 rounded-lg bg-[#252525] text-white text-sm font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="space-y-4">
                {reportError && (
                  <p className="p-3 rounded-lg bg-[#D32F2F]/10 text-xs text-[#D32F2F]">
                    {reportError}
                  </p>
                )}
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Reason for Report
                  </label>
                  <textarea
                    rows={3}
                    required
                    minLength={5}
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Explain why this request appears fake, duplicate, or suspicious..."
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={reportSubmitting}
                  className="w-full py-2.5 rounded-lg bg-[#D32F2F] text-white text-sm font-semibold hover:bg-[#8E0000] disabled:opacity-60 cursor-pointer"
                >
                  {reportSubmitting ? 'Submitting…' : 'Submit Report'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
