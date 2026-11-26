import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplet,
  Eye,
  Flag,
  LocateFixed,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { DonorMap } from '../components/DonorMap';
import { IndiaLocationSelector } from '../components/IndiaLocationSelector';
import { useAuth } from '../context/AuthContext';
import {
  DEFAULT_DEMO_LOCATION,
  formatIndianMobile,
  formatISTDateOnly,
} from '../data/indiaLocations';
import {
  BLOOD_GROUPS,
  type BloodGroup,
  type DonorProfile,
  type IndianLocation,
} from '../types/blood';

type AvailabilityFilter = 'true' | 'all' | 'false';
type SortOption = 'distance' | 'availability' | 'donations';

export function FindDonorsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, apiFetch } = useAuth();

  const initialBg = (searchParams.get('bloodGroup') as BloodGroup) || '';

  const [bloodGroup, setBloodGroup] = useState<string>(
    BLOOD_GROUPS.includes(initialBg as BloodGroup) ? initialBg : ''
  );
  const [includeCompatible, setIncludeCompatible] = useState(true);
  const [availabilityFilter, setAvailabilityFilter] = useState<AvailabilityFilter>('true');
  const [sortBy, setSortBy] = useState<SortOption>('distance');
  const [maxDistanceKm, setMaxDistanceKm] = useState<number>(0);
  const [page, setPage] = useState(1);
  const limit = 6;

  const [locationFilter, setLocationFilter] = useState<Partial<IndianLocation>>({
    country: 'India',
    state: DEFAULT_DEMO_LOCATION.state,
    district: DEFAULT_DEMO_LOCATION.district,
    city: DEFAULT_DEMO_LOCATION.city,
    area: '',
    pincode: '',
    lat: DEFAULT_DEMO_LOCATION.lat,
    lng: DEFAULT_DEMO_LOCATION.lng,
  });

  const [donors, setDonors] = useState<DonorProfile[]>([]);
  const [mapDonors, setMapDonors] = useState<DonorProfile[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [center, setCenter] = useState<{ lat: number; lng: number }>({
    lat: DEFAULT_DEMO_LOCATION.lat,
    lng: DEFAULT_DEMO_LOCATION.lng,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  // View Profile modal state
  const [viewingDonor, setViewingDonor] = useState<DonorProfile | null>(null);

  // Connect modal state
  const [connectingDonor, setConnectingDonor] = useState<DonorProfile | null>(null);
  const [hospitalName, setHospitalName] = useState('The Mission Hospital, Durgapur');
  const [connectMessage, setConnectMessage] = useState('');
  const [connectSubmitting, setConnectSubmitting] = useState(false);
  const [connectResult, setConnectResult] = useState<{
    donorPhone: string;
    donorName: string;
    emailStatus?: string;
    smsStatus?: string;
    message: string;
  } | null>(null);
  const [connectError, setConnectError] = useState<string | null>(null);

  // Report donor modal state
  const [reportingDonor, setReportingDonor] = useState<DonorProfile | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportResult, setReportResult] = useState<string | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);

  const fetchDonors = useCallback(
    async (targetPage = page) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (bloodGroup) params.set('bloodGroup', bloodGroup);
        params.set('compatible', String(includeCompatible));
        params.set('availableOnly', availabilityFilter);
        params.set('sortBy', sortBy);
        params.set('page', String(targetPage));
        params.set('limit', String(limit));
        if (locationFilter.state) params.set('state', locationFilter.state);
        if (locationFilter.district) params.set('district', locationFilter.district);
        if (locationFilter.city) params.set('city', locationFilter.city);
        if (locationFilter.area) params.set('area', locationFilter.area);
        if (locationFilter.pincode && locationFilter.pincode.length === 6) {
          params.set('pincode', locationFilter.pincode);
        }
        if (maxDistanceKm > 0) params.set('maxDistanceKm', String(maxDistanceKm));
        if (locationFilter.lat && locationFilter.lng) {
          params.set('lat', String(locationFilter.lat));
          params.set('lng', String(locationFilter.lng));
        }

        const res = await fetch(`/api/donors?${params.toString()}`);
        const data = (await res.json()) as {
          donors: DonorProfile[];
          allMatched?: DonorProfile[];
          center: { lat: number; lng: number };
          total: number;
          page: number;
          totalPages: number;
          error?: string;
        };
        if (!res.ok) throw new Error(data.error || 'Failed to load donors');
        setDonors(data.donors || []);
        setMapDonors(data.allMatched || data.donors || []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
        setPage(data.page ?? 1);
        if (data.center) setCenter(data.center);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [
      bloodGroup,
      includeCompatible,
      availabilityFilter,
      sortBy,
      locationFilter,
      maxDistanceKm,
      page,
    ]
  );

  useEffect(() => {
    void fetchDonors(page);
  }, [fetchDonors, page]);

  const handleUseMyLocation = () => {
    setGeoMessage(null);
    if (!navigator.geolocation) {
      setGeoMessage('Browser geolocation is not supported on this device.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationFilter({
          country: 'India',
          state: '',
          district: '',
          city: '',
          area: '',
          pincode: '',
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setMaxDistanceKm(100);
        setPage(1);
        setGeoMessage('Using your current GPS coordinates (sorted by km distance).');
      },
      () => {
        setGeoMessage('Location permission denied. Use State/City/PIN filters below.');
      },
      { timeout: 6000 }
    );
  };

  const handleSearchAllIndia = () => {
    setGeoMessage(null);
    setLocationFilter({
      country: 'India',
      state: '',
      district: '',
      city: '',
      area: '',
      pincode: '',
    });
    setMaxDistanceKm(0);
    setPage(1);
  };

  const handleResetDurgapur = () => {
    setGeoMessage(null);
    setLocationFilter({
      country: 'India',
      state: DEFAULT_DEMO_LOCATION.state,
      district: DEFAULT_DEMO_LOCATION.district,
      city: DEFAULT_DEMO_LOCATION.city,
      area: '',
      pincode: '',
      lat: DEFAULT_DEMO_LOCATION.lat,
      lng: DEFAULT_DEMO_LOCATION.lng,
    });
    setMaxDistanceKm(0);
    setPage(1);
  };

  const handleRequestBloodForDonor = (donor: DonorProfile) => {
    const q = new URLSearchParams({
      create: 'true',
      bloodGroup: donor.bloodGroup,
      state: donor.location.state,
      district: donor.location.district,
      city: donor.location.city,
      area: donor.location.area,
      pincode: donor.location.pincode,
    });
    navigate(`/emergency-requests?${q.toString()}`);
  };

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connectingDonor) return;
    setConnectSubmitting(true);
    setConnectError(null);
    try {
      const data = await apiFetch<{
        donorPhone: string;
        donorName: string;
        emailStatus?: string;
        smsStatus?: string;
        message: string;
      }>(`/api/donors/${encodeURIComponent(connectingDonor.id)}/connect`, {
        method: 'POST',
        body: JSON.stringify({
          hospitalName,
          message: connectMessage,
        }),
      });
      setConnectResult(data);
    } catch (err) {
      setConnectError((err as Error).message);
    } finally {
      setConnectSubmitting(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingDonor) return;
    setReportSubmitting(true);
    setReportError(null);
    try {
      await apiFetch('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          targetType: 'donor',
          targetId: reportingDonor.userId || reportingDonor.id,
          targetLabel: `${reportingDonor.fullName} (${reportingDonor.bloodGroup}, ${reportingDonor.location.city})`,
          reason: reportReason,
        }),
      });
      setReportResult('Report submitted to platform administrators for review.');
      setReportReason('');
    } catch (err) {
      setReportError((err as Error).message);
    } finally {
      setReportSubmitting(false);
    }
  };

  const handleOpenProfile = async (donor: DonorProfile) => {
    setViewingDonor(donor);
    try {
      const res = await fetch(`/api/donors/${encodeURIComponent(donor.id)}`);
      if (res.ok) {
        const data = (await res.json()) as { donor: DonorProfile };
        if (data.donor) {
          setViewingDonor({ ...data.donor, distanceKm: donor.distanceKm });
        }
      }
    } catch {
      // Keep summary donor object if network fetch fails
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-3xl text-[#252525] tracking-tight">
            Find Blood Donors Across India
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-neutral-600">
            Filter verified donors by blood group, state, district, city, 6-digit PIN code,
            availability, and distance in kilometers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleUseMyLocation}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-[#252525] hover:bg-neutral-50 cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5 text-[#C62828]" />
            <span>Nearby Me</span>
          </button>
          <button
            type="button"
            onClick={handleResetDurgapur}
            className="px-3.5 py-2 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-[#252525] hover:bg-neutral-50 cursor-pointer"
          >
            Durgapur Demo Hub
          </button>
          <button
            type="button"
            onClick={handleSearchAllIndia}
            className="px-3.5 py-2 rounded-lg border border-[#C62828]/40 bg-[#C62828]/5 text-xs font-semibold text-[#C62828] hover:bg-[#C62828]/10 cursor-pointer"
          >
            Search All India
          </button>
        </div>
      </div>

      {geoMessage && (
        <p className="text-xs text-neutral-700 bg-white border border-neutral-200 rounded-lg px-4 py-2.5">
          {geoMessage}
        </p>
      )}

      {/* Filter Panel */}
      <section className="bg-white rounded-xl border border-neutral-200 p-6 space-y-6">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
            <label className="text-xs font-semibold text-neutral-700">
              Select Needed Blood Group
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-neutral-700">
              <input
                type="checkbox"
                checked={includeCompatible}
                onChange={(e) => {
                  setIncludeCompatible(e.target.checked);
                  setPage(1);
                }}
                className="accent-[#C62828] w-4 h-4"
              />
              <span>Include ABO/Rh compatible donor groups</span>
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setBloodGroup('');
                setPage(1);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                bloodGroup === ''
                  ? 'bg-[#252525] text-white border-[#252525]'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-400'
              }`}
            >
              All Groups
            </button>
            {BLOOD_GROUPS.map((bg) => (
              <button
                key={bg}
                type="button"
                onClick={() => {
                  setBloodGroup(bg);
                  setPage(1);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  bloodGroup === bg
                    ? 'bg-[#C62828] text-white border-[#C62828]'
                    : 'bg-white text-[#252525] border-neutral-300 hover:border-[#C62828]'
                }`}
              >
                {bg}
              </button>
            ))}
          </div>
        </div>

        {/* Hierarchical Indian Location Dropdowns */}
        <IndiaLocationSelector
          value={locationFilter}
          onChange={(next) => {
            setLocationFilter(next);
            setPage(1);
          }}
          allowAllOption
          compact
        />

        {/* Radius, Availability & Sorting Controls */}
        <div className="pt-4 border-t border-neutral-200 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-5 flex items-center gap-3">
            <label
              htmlFor="radius-km"
              className="text-xs font-medium text-neutral-700 whitespace-nowrap"
            >
              Max Distance:
            </label>
            <input
              id="radius-km"
              type="range"
              min={0}
              max={500}
              step={10}
              value={maxDistanceKm}
              onChange={(e) => {
                setMaxDistanceKm(Number(e.target.value));
                setPage(1);
              }}
              className="flex-1 accent-[#C62828]"
            />
            <span className="text-xs font-mono font-semibold text-[#252525] tabular-nums w-20 text-right">
              {maxDistanceKm === 0 ? 'Any km' : `${maxDistanceKm} km`}
            </span>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by availability"
              value={availabilityFilter}
              onChange={(e) => {
                setAvailabilityFilter(e.target.value as AvailabilityFilter);
                setPage(1);
              }}
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs font-medium text-[#252525]"
            >
              <option value="true">Available Donors Only</option>
              <option value="all">All Donors (Available &amp; Cooldown)</option>
              <option value="false">In Cooldown Only</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Sort donors"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortOption);
                setPage(1);
              }}
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs font-medium text-[#252525]"
            >
              <option value="distance">Sort: Nearest (km)</option>
              <option value="availability">Sort: Availability</option>
              <option value="donations">Sort: Most Donations</option>
            </select>
          </div>

          <div className="md:col-span-2 flex justify-end">
            <button
              type="button"
              onClick={() => void fetchDonors(1)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#C62828] text-white text-xs font-semibold hover:bg-[#8E0000] transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Search</span>
            </button>
          </div>
        </div>
      </section>

      {/* Results & Interactive OpenStreetMap */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Donor List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-bold text-lg text-[#252525] tabular-nums">
              {loading
                ? 'Searching donors…'
                : `${total} Matching Donor${total === 1 ? '' : 's'} (Page ${page} of ${totalPages})`}
            </h2>
            {locationFilter.city && (
              <span className="text-xs text-neutral-600">
                Centered near {locationFilter.city}, {locationFilter.state}
              </span>
            )}
          </div>

          {error && (
            <div className="p-4 rounded-xl border border-[#D32F2F]/30 bg-[#D32F2F]/5 text-sm text-[#D32F2F]">
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-36 rounded-xl border border-neutral-200 bg-white animate-pulse"
                />
              ))}
            </div>
          ) : donors.length === 0 ? (
            <div className="bg-white rounded-xl border border-neutral-200 p-8 text-center space-y-3">
              <p className="font-display font-bold text-lg text-[#252525]">
                No donors matched this exact filter
              </p>
              <p className="text-sm text-neutral-600 max-w-md mx-auto">
                Try clearing the area/PIN filter, widening the kilometer radius, including
                unavailable donors, or searching across all of India.
              </p>
              <button
                type="button"
                onClick={handleSearchAllIndia}
                className="px-4 py-2 rounded-lg bg-[#C62828] text-white text-sm font-semibold hover:bg-[#8E0000] cursor-pointer"
              >
                Show All Indian Donors
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {donors.map((donor) => (
                  <article
                    key={donor.id}
                    className="bg-white rounded-xl border border-neutral-200 p-5 hover:border-neutral-300 transition-colors space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600">
                          <span
                            className={`font-semibold inline-flex items-center gap-1 ${
                              donor.isAvailable ? 'text-[#2E7D32]' : 'text-neutral-500'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {donor.isAvailable ? 'Available to Donate' : 'Cooldown Period'}
                            </span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{donor.totalDonations} donations</span>
                          {donor.verified && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-[#252525]">
                                <ShieldCheck
                                  className="w-3.5 h-3.5 text-[#C62828]"
                                  aria-hidden="true"
                                />
                                Verified
                              </span>
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          {donor.profilePicture ? (
                            <img
                              src={donor.profilePicture}
                              alt={donor.fullName}
                              className="w-11 h-11 rounded-lg object-cover border border-neutral-200 shrink-0"
                            />
                          ) : (
                            <span className="w-11 h-11 rounded-lg bg-[#C62828]/10 text-[#C62828] font-display font-extrabold text-lg flex items-center justify-center shrink-0">
                              {donor.bloodGroup}
                            </span>
                          )}
                          <div>
                            <h3 className="font-display font-bold text-base text-[#252525]">
                              {donor.fullName}{' '}
                              {donor.profilePicture && (
                                <span className="text-sm font-bold text-[#C62828] ml-1">
                                  ({donor.bloodGroup})
                                </span>
                              )}
                            </h3>
                            <p className="text-sm text-neutral-600 flex items-center gap-1.5">
                              <MapPin
                                className="w-3.5 h-3.5 text-neutral-400 shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                {donor.location.area}, {donor.location.city},{' '}
                                {donor.location.district}, {donor.location.state} –{' '}
                                <span className="font-mono tabular-nums">
                                  {donor.location.pincode}
                                </span>
                              </span>
                            </p>
                          </div>
                        </div>

                        <p className="text-xs text-neutral-500 pt-1">
                          Last donated:{' '}
                          {donor.lastDonationDate
                            ? formatISTDateOnly(donor.lastDonationDate)
                            : 'Hidden or not recorded'}
                          {donor.maskedPhone ? ` · Contact: ${donor.maskedPhone}` : ''}
                          {donor.medicalNotes ? ` · ${donor.medicalNotes}` : ''}
                        </p>
                      </div>

                      <span className="text-xs font-mono font-semibold text-[#252525] tabular-nums shrink-0">
                        {donor.distanceKm !== null && donor.distanceKm !== undefined
                          ? `~${donor.distanceKm} km away`
                          : 'Matched via PIN / City'}
                      </span>
                    </div>

                    {/* Action Bar: Contact, View Profile, Request Blood, Report */}
                    <div className="pt-3 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setConnectingDonor(donor);
                            setConnectResult(null);
                            setConnectError(null);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C62828] text-white text-xs font-semibold hover:bg-[#8E0000] transition-colors cursor-pointer"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Contact</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleOpenProfile(donor)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-300 bg-white text-[#252525] text-xs font-semibold hover:bg-neutral-50 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Profile</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRequestBloodForDonor(donor)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D32F2F]/35 bg-[#D32F2F]/5 text-[#D32F2F] text-xs font-semibold hover:bg-[#D32F2F]/10 transition-colors cursor-pointer"
                        >
                          <Droplet className="w-3.5 h-3.5" />
                          <span>Request Blood</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setReportingDonor(donor);
                          setReportReason('');
                          setReportResult(null);
                          setReportError(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-neutral-500 hover:text-[#D32F2F] hover:bg-neutral-50 transition-colors cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>Report</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <nav
                  aria-label="Donor search pagination"
                  className="pt-4 flex items-center justify-between border-t border-neutral-200"
                >
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-[#252525] disabled:opacity-40 hover:bg-neutral-50 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPage(p)}
                        className={`w-8 h-8 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                          p === page
                            ? 'bg-[#C62828] text-white'
                            : 'bg-white border border-neutral-300 text-[#252525] hover:bg-neutral-50'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-[#252525] disabled:opacity-40 hover:bg-neutral-50 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </nav>
              )}
            </>
          )}
        </div>

        {/* Interactive OpenStreetMap */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <DonorMap
            donors={mapDonors}
            center={center}
            onSelectDonor={(donor) => {
              setConnectingDonor(donor);
              setConnectResult(null);
              setConnectError(null);
            }}
            heightClass="h-[460px]"
          />
        </div>
      </div>

      {/* View Donor Profile Modal */}
      {viewingDonor && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-modal-title"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-xl border border-neutral-200 max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-200 pb-4">
              <div className="flex items-center gap-3">
                {viewingDonor.profilePicture ? (
                  <img
                    src={viewingDonor.profilePicture}
                    alt={viewingDonor.fullName}
                    className="w-12 h-12 rounded-xl object-cover border border-neutral-200 shrink-0"
                  />
                ) : (
                  <span className="w-12 h-12 rounded-xl bg-[#C62828] text-white font-display font-extrabold text-xl flex items-center justify-center shrink-0">
                    {viewingDonor.bloodGroup}
                  </span>
                )}
                <div>
                  <h2 id="profile-modal-title" className="font-display font-bold text-lg text-[#252525]">
                    {viewingDonor.fullName} ({viewingDonor.bloodGroup})
                  </h2>
                  <p className="text-xs text-neutral-600">
                    {viewingDonor.isAvailable ? 'Available to Donate' : 'Currently in Cooldown'} ·{' '}
                    {viewingDonor.age} yrs · {viewingDonor.gender || 'Donor'} ·{' '}
                    {viewingDonor.weightKg} kg
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingDonor(null)}
                aria-label="Close profile modal"
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs font-medium text-neutral-500">Location in India</p>
                <p className="text-[#252525] font-medium mt-0.5">
                  {viewingDonor.location.address ? `${viewingDonor.location.address}, ` : ''}
                  {viewingDonor.location.area}, {viewingDonor.location.city},{' '}
                  {viewingDonor.location.district}, {viewingDonor.location.state} –{' '}
                  <span className="font-mono tabular-nums">{viewingDonor.location.pincode}</span>
                </p>
                <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
                  {viewingDonor.distanceKm !== null && viewingDonor.distanceKm !== undefined
                    ? `Approx. ${viewingDonor.distanceKm} km from search center`
                    : 'Matched via Indian city / PIN directory'}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-2 border-t border-neutral-200">
                <div>
                  <p className="text-xs text-neutral-500">Last Donation</p>
                  <p className="font-medium text-[#252525] mt-0.5">
                    {viewingDonor.lastDonationDate
                      ? formatISTDateOnly(viewingDonor.lastDonationDate)
                      : 'Private / None'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-neutral-500">Total Donations</p>
                  <p className="font-medium text-[#252525] mt-0.5 tabular-nums">
                    {viewingDonor.totalDonations}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-neutral-500">Contact Privacy</p>
                  <p className="font-medium text-[#252525] mt-0.5 text-xs">
                    {viewingDonor.maskedPhone || '+91 Protected'}
                  </p>
                </div>
              </div>

              {viewingDonor.medicalNotes && (
                <div className="pt-2 border-t border-neutral-200">
                  <p className="text-xs text-neutral-500">Coordination Notes</p>
                  <p className="text-neutral-700 mt-0.5">{viewingDonor.medicalNotes}</p>
                </div>
              )}

              {viewingDonor.donationHistory && viewingDonor.donationHistory.length > 0 && (
                <div className="pt-2 border-t border-neutral-200 space-y-2">
                  <p className="text-xs font-semibold text-neutral-700">Recent Donation History</p>
                  <div className="space-y-2">
                    {viewingDonor.donationHistory.slice(0, 4).map((h) => (
                      <div
                        key={h.id}
                        className="p-2.5 rounded-lg bg-[#F8F9FA] border border-neutral-200 text-xs flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-semibold text-[#252525]">{h.hospitalName}</p>
                          <p className="text-neutral-600">{h.city}</p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-neutral-500 tabular-nums">
                          <Clock className="w-3 h-3" />
                          <span>{formatISTDateOnly(h.date)}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-neutral-200 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const target = viewingDonor;
                  setViewingDonor(null);
                  setConnectingDonor(target);
                  setConnectResult(null);
                  setConnectError(null);
                }}
                className="flex-1 py-2.5 px-4 rounded-lg bg-[#C62828] text-white text-xs font-semibold hover:bg-[#8E0000] cursor-pointer"
              >
                Contact Donor
              </button>
              <button
                type="button"
                onClick={() => handleRequestBloodForDonor(viewingDonor)}
                className="flex-1 py-2.5 px-4 rounded-lg border border-neutral-300 text-xs font-semibold text-[#252525] hover:bg-neutral-50 cursor-pointer"
              >
                Request Blood
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Connect with Donor Modal */}
      {connectingDonor && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="connect-modal-title"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-xl border border-neutral-200 max-w-md w-full p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="connect-modal-title" className="font-display font-bold text-lg text-[#252525]">
                  Connect with {connectingDonor.fullName}
                </h2>
                <p className="text-xs text-neutral-600 mt-0.5">
                  {connectingDonor.bloodGroup} · {connectingDonor.location.area},{' '}
                  {connectingDonor.location.city} ({connectingDonor.location.pincode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConnectingDonor(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!isAuthenticated ? (
              <div className="space-y-4">
                <p className="text-sm text-neutral-700 leading-relaxed">
                  To protect donor mobile privacy (+91), please sign in or create a quick requester
                  account to send an alert and view direct contact details.
                </p>
                <div className="flex items-center gap-3">
                  <Link
                    to="/login"
                    className="flex-1 text-center py-2.5 px-4 rounded-lg bg-[#C62828] text-white text-sm font-semibold hover:bg-[#8E0000]"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="flex-1 text-center py-2.5 px-4 rounded-lg border border-neutral-300 text-sm font-semibold text-[#252525] hover:bg-neutral-50"
                  >
                    Register
                  </Link>
                </div>
              </div>
            ) : connectResult ? (
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-[#2E7D32]/10 border border-[#2E7D32]/25 text-sm text-[#2E7D32] space-y-1">
                  <p className="font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{connectResult.message}</span>
                  </p>
                  <p className="text-xs text-[#252525]">
                    Email: {connectResult.emailStatus || 'Not Configured'} · SMS:{' '}
                    {connectResult.smsStatus || 'Not Configured'}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-neutral-50 border border-neutral-200 space-y-1">
                  <p className="text-xs text-neutral-500">Donor Mobile (India +91)</p>
                  <p className="font-mono font-bold text-lg text-[#252525] flex items-center gap-2 tabular-nums">
                    <Phone className="w-4 h-4 text-[#C62828]" />
                    <span>{formatIndianMobile(connectResult.donorPhone)}</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setConnectingDonor(null)}
                  className="w-full py-2.5 rounded-lg bg-[#252525] text-white text-sm font-semibold cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : connectingDonor.privacyPreferences?.allowDirectContact === false ? (
              <div className="space-y-4">
                <p className="text-sm text-neutral-700 leading-relaxed">
                  This donor has disabled direct contact requests in their privacy settings. Please
                  publish an Emergency Blood Request so compatible nearby donors can pledge
                  directly.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const target = connectingDonor;
                    setConnectingDonor(null);
                    handleRequestBloodForDonor(target);
                  }}
                  className="w-full py-2.5 rounded-lg bg-[#C62828] text-white text-sm font-semibold hover:bg-[#8E0000] cursor-pointer"
                >
                  Submit Emergency Request Instead
                </button>
              </div>
            ) : (
              <form onSubmit={handleConnectSubmit} className="space-y-4">
                {connectError && (
                  <p className="p-3 rounded-lg bg-[#D32F2F]/10 text-xs text-[#D32F2F]">
                    {connectError}
                  </p>
                )}

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Hospital / Blood Centre Name
                  </label>
                  <input
                    type="text"
                    required
                    value={hospitalName}
                    onChange={(e) => setHospitalName(e.target.value)}
                    placeholder="e.g. The Mission Hospital, Durgapur"
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Coordination Message
                  </label>
                  <textarea
                    rows={3}
                    value={connectMessage}
                    onChange={(e) => setConnectMessage(e.target.value)}
                    placeholder="Share ward/blood bank counter details and urgency..."
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={connectSubmitting}
                  className="w-full py-2.5 rounded-lg bg-[#C62828] text-white text-sm font-semibold hover:bg-[#8E0000] disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
                >
                  <Droplet className="w-4 h-4" />
                  <span>{connectSubmitting ? 'Sending Alert…' : 'Send Coordination Alert'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Report Donor Modal */}
      {reportingDonor && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-xl border border-neutral-200 max-w-md w-full p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display font-bold text-lg text-[#252525]">
                  Report Account ({reportingDonor.fullName})
                </h2>
                <p className="text-xs text-neutral-600 mt-0.5">
                  Flag incorrect blood group, unreachable mobile number, or suspicious activity.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportingDonor(null)}
                aria-label="Close report modal"
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!isAuthenticated ? (
              <div className="space-y-4">
                <p className="text-sm text-neutral-700">
                  Please sign in to submit a moderation report for administrator review.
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
                  onClick={() => setReportingDonor(null)}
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
                    placeholder="Describe why this profile should be reviewed..."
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
