import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Droplet,
  Hospital,
  MapPin,
  Search,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { formatIST } from '../data/indiaLocations';
import {
  BLOOD_GROUP_NOTES,
  BLOOD_GROUPS,
  COMPATIBLE_DONORS_FOR_RECIPIENT,
  RECIPIENTS_FOR_DONOR,
  type BloodGroup,
  type BloodRequest,
  type PlatformStats,
} from '../types/blood';

export function HomePage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [urgentRequests, setUrgentRequests] = useState<BloodRequest[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<BloodGroup>('O+');
  const [loading, setLoading] = useState(true);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [campImgFailed, setCampImgFailed] = useState(false);
  const [hospitalImgFailed, setHospitalImgFailed] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/locations/stats').then((r) => r.json()),
      fetch('/api/requests').then((r) => r.json()),
    ])
      .then(([statsData, reqData]) => {
        if (!active) return;
        setStats(statsData as PlatformStats);
        const list = ((reqData as { requests?: BloodRequest[] }).requests || []).filter(
          (r) => r.status === 'Open' || r.status === 'Partially Fulfilled'
        );
        setUrgentRequests(list.slice(0, 4));
      })
      .catch(() => {
        // Leave empty gracefully
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const howItWorksSteps = [
    {
      num: '01',
      title: 'Register as a donor or requester',
      description:
        'Verify your +91 mobile number, blood group, and exact Indian location down to district, city, and 6-digit PIN code.',
    },
    {
      num: '02',
      title: 'Search for compatible donors',
      description:
        'Filter available donors across 28 States and 8 Union Territories by ABO/Rh compatibility and distance in kilometers.',
    },
    {
      num: '03',
      title: 'Submit or respond to a blood request',
      description:
        'Post hospital emergencies with urgency and required units, alerting compatible nearby donors via email and SMS.',
    },
    {
      num: '04',
      title: 'Connect and coordinate donation',
      description:
        'Review donor pledges, confirm arrival times in IST, and track fulfillment from open request to completed donation.',
    },
  ];

  return (
    <main>
      {/* Hero Section */}
      <section className="bg-white border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Copy & Primary Actions */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="text-sm font-medium text-[#C62828] flex items-center gap-2">
                <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Serving all 28 States &amp; 8 Union Territories · Default Hub: Durgapur, WB</span>
              </div>

              <h1
                className="font-display font-extrabold text-[#252525] tracking-tight leading-[1.1]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Donate Blood, Save Lives
              </h1>

              <p className="text-base sm:text-lg text-neutral-600 max-w-xl leading-relaxed">
                Find blood donors near you and help save lives across India. Search verified
                voluntary donors by blood group, state, district, city, and 6-digit PIN code.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/find-donors"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#C62828] text-white font-semibold text-sm hover:bg-[#8E0000] transition-colors whitespace-nowrap shrink-0"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                  <span>Find Blood Donors</span>
                </Link>

                <Link
                  to="/become-a-donor"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-neutral-300 bg-white text-[#252525] font-semibold text-sm hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-4 h-4 text-[#C62828]" aria-hidden="true" />
                  <span>Become a Donor</span>
                </Link>

                <Link
                  to="/emergency-requests?create=true"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#D32F2F]/35 bg-[#D32F2F]/5 text-[#D32F2F] font-semibold text-sm hover:bg-[#D32F2F]/10 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Request Emergency Blood</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>

              <p className="text-xs text-neutral-500 pt-1">
                100% voluntary &amp; non-remunerated (₹0) · +91 mobile &amp; email alerts · Asia/Kolkata (IST)
              </p>
            </div>

            {/* Right Dominant Hero Visual */}
            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-neutral-200 bg-neutral-100">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_blood_donation_india_1795693026991.jpg"
                    alt="Doctor assisting a voluntary blood donor inside an Indian hospital blood bank"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#C62828]/10 to-neutral-100 p-8 text-center">
                    <Droplet className="w-12 h-12 text-[#C62828] mb-3" />
                    <p className="font-display font-semibold text-[#252525]">
                      Voluntary Blood Donation Network – India
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-column India Network Metric Strip */}
          <div className="mt-10 pt-8 border-t border-neutral-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-xs font-medium text-neutral-500">Available Donors</p>
              <p className="mt-1 text-2xl sm:text-3xl font-display font-bold text-[#252525] tabular-nums">
                {stats ? stats.availableDonors : '—'}
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">
                {stats ? `${stats.totalDonors} total registered` : 'Loading registry'}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-neutral-500">Open Emergency Requests</p>
              <p className="mt-1 text-2xl sm:text-3xl font-display font-bold text-[#D32F2F] tabular-nums">
                {stats ? stats.openRequests : '—'}
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">
                {stats ? `${stats.criticalRequests} critical hospital alerts` : 'Active cases'}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-neutral-500">Indian Cities Active</p>
              <p className="mt-1 text-2xl sm:text-3xl font-display font-bold text-[#252525] tabular-nums">
                {stats ? stats.citiesCovered : '—'}
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">Durgapur, Kolkata, Delhi, Bengaluru &amp; more</p>
            </div>

            <div>
              <p className="text-xs font-medium text-neutral-500">Location Coverage</p>
              <p className="mt-1 text-2xl sm:text-3xl font-display font-bold text-[#252525] tabular-nums">
                28 + 8
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">All Indian States &amp; Union Territories</p>
            </div>
          </div>
        </div>
      </section>

      {/* Blood Group Directory & Compatibility Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#252525] tracking-tight">
              Search by Blood Group
            </h2>
            <p className="mt-2 text-sm sm:text-base text-neutral-600 max-w-2xl">
              Select any of the eight ABO/Rh blood groups to inspect compatibility and locate active
              donors in your Indian city or PIN code.
            </p>
          </div>
          <Link
            to={`/find-donors?bloodGroup=${encodeURIComponent(selectedGroup)}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#C62828] hover:text-[#8E0000] whitespace-nowrap shrink-0"
          >
            <span>Find {selectedGroup} Donors</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {BLOOD_GROUPS.map((bg) => {
            const count = stats?.bloodGroupCounts[bg] ?? 0;
            const isSelected = selectedGroup === bg;
            return (
              <button
                key={bg}
                type="button"
                onClick={() => setSelectedGroup(bg)}
                className={`p-4 rounded-xl border text-left transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-[#C62828] border-[#C62828] text-white'
                    : 'bg-white border-neutral-200 text-[#252525] hover:border-[#C62828]/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display font-extrabold text-2xl tracking-tight">{bg}</span>
                  <Droplet
                    className={`w-4 h-4 ${isSelected ? 'text-white fill-white/25' : 'text-[#C62828]'}`}
                    aria-hidden="true"
                  />
                </div>
                <p
                  className={`mt-3 text-xs tabular-nums ${
                    isSelected ? 'text-white/90' : 'text-neutral-600'
                  }`}
                >
                  {count} available
                </p>
              </button>
            );
          })}
        </div>

        {/* Compatibility Summary Bar */}
        <div className="mt-6 bg-white rounded-xl border border-neutral-200 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5">
            <h3 className="font-display font-bold text-lg text-[#252525]">
              Blood Group {selectedGroup} Compatibility
            </h3>
            <p className="mt-1 text-sm text-neutral-600">{BLOOD_GROUP_NOTES[selectedGroup]}</p>
          </div>
          <div className="lg:col-span-3">
            <p className="text-xs font-medium text-neutral-500">Can receive RBCs from</p>
            <p className="mt-1 text-sm font-semibold text-[#252525]">
              {COMPATIBLE_DONORS_FOR_RECIPIENT[selectedGroup].join(', ')}
            </p>
          </div>
          <div className="lg:col-span-2">
            <p className="text-xs font-medium text-neutral-500">Can donate RBCs to</p>
            <p className="mt-1 text-sm font-semibold text-[#252525]">
              {RECIPIENTS_FOR_DONOR[selectedGroup].join(', ')}
            </p>
          </div>
          <div className="lg:col-span-2 flex lg:justify-end">
            <button
              type="button"
              onClick={() => navigate(`/find-donors?bloodGroup=${encodeURIComponent(selectedGroup)}`)}
              className="w-full lg:w-auto px-4 py-2.5 rounded-lg bg-[#C62828] text-white text-sm font-semibold hover:bg-[#8E0000] transition-colors whitespace-nowrap cursor-pointer"
            >
              Search {selectedGroup}
            </button>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-white border-y border-neutral-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 space-y-8">
              <div>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#252525] tracking-tight">
                  How It Works
                </h2>
                <p className="mt-2 text-sm sm:text-base text-neutral-600 max-w-xl">
                  Built for rapid hospital coordination and safe voluntary donation across India.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {howItWorksSteps.map((step) => (
                  <div
                    key={step.num}
                    className="p-5 rounded-xl border border-neutral-200 bg-[#F8F9FA]/60 space-y-2"
                  >
                    <p className="font-mono text-xs font-semibold text-[#C62828] tabular-nums">
                      Step {step.num}
                    </p>
                    <h3 className="font-display font-bold text-base text-[#252525]">
                      {step.title}
                    </h3>
                    <p className="text-sm text-neutral-600 leading-relaxed">{step.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col">
              <div className="flex-1 min-h-[280px] rounded-xl overflow-hidden border border-neutral-200 bg-neutral-100">
                {!campImgFailed ? (
                  <img
                    src="/src/assets/images/community_donor_drive_india_1795693027608.jpg"
                    alt="Community voluntary blood donation camp in an Indian university hall"
                    referrerPolicy="no-referrer"
                    onError={() => setCampImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-6 text-center text-sm text-neutral-500">
                    Voluntary Blood Donation Drive – India
                  </div>
                )}
              </div>
              <div className="mt-4 flex items-start gap-3 text-sm text-neutral-600">
                <ShieldCheck className="w-5 h-5 text-[#2E7D32] shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  Every donor registration checks standard NBTC eligibility (ages 18–65, weight
                  at least 45 kg, and 90-day recovery window between whole-blood donations).
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Emergency Blood Requests Feed */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#252525] tracking-tight">
              Active Emergency Blood Requests
            </h2>
            <p className="mt-2 text-sm sm:text-base text-neutral-600 max-w-2xl">
              Verified urgent hospital needs across Durgapur, Bhubaneswar, Delhi, Bengaluru, and
              other Indian cities. Respond directly to pledge a unit.
            </p>
          </div>
          <Link
            to="/emergency-requests"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-neutral-300 bg-white text-sm font-semibold text-[#252525] hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0"
          >
            <span>View All Requests</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-32 rounded-xl border border-neutral-200 bg-white animate-pulse"
                  />
                ))}
              </div>
            ) : urgentRequests.length === 0 ? (
              <div className="bg-white rounded-xl border border-neutral-200 p-8 text-center">
                <p className="font-display font-semibold text-[#252525]">
                  No active emergency requests right now
                </p>
                <p className="mt-1 text-sm text-neutral-600">
                  Submit a new emergency blood request if a patient requires urgent support.
                </p>
              </div>
            ) : (
              urgentRequests.map((req) => (
                <article
                  key={req.id}
                  className="bg-white rounded-xl border border-neutral-200 p-5 hover:border-neutral-300 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600">
                        <span
                          className={`font-semibold ${
                            req.urgency === 'Critical' ? 'text-[#D32F2F]' : 'text-[#252525]'
                          }`}
                        >
                          {req.urgency} Priority
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{req.status}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatIST(req.createdAt)}</span>
                      </div>

                      <h3 className="font-display font-bold text-lg text-[#252525]">
                        {req.bloodGroup} Required for {req.patientName}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-neutral-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Hospital className="w-4 h-4 text-[#C62828]" aria-hidden="true" />
                          <span>{req.hospitalName}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-neutral-400" aria-hidden="true" />
                          <span>
                            {req.location.area}, {req.location.city}, {req.location.state} –{' '}
                            <span className="font-mono tabular-nums">{req.location.pincode}</span>
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                      <div className="text-left sm:text-right">
                        <p className="text-xs text-neutral-500">Units Needed</p>
                        <p className="font-display font-bold text-xl text-[#C62828] tabular-nums">
                          {req.unitsFulfilled}/{req.unitsRequired}
                        </p>
                      </div>
                      <Link
                        to={`/emergency-requests?highlight=${encodeURIComponent(req.id)}`}
                        className="px-4 py-2 rounded-lg bg-[#C62828] text-white text-xs font-semibold hover:bg-[#8E0000] transition-colors whitespace-nowrap"
                      >
                        Respond / Pledge
                      </Link>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>

          <aside className="lg:col-span-4 space-y-5">
            <div className="rounded-xl overflow-hidden border border-neutral-200 bg-white">
              <div className="h-52 bg-neutral-100">
                {!hospitalImgFailed ? (
                  <img
                    src="/src/assets/images/emergency_hospital_care_india_1795693028497.jpg"
                    alt="Modern Indian hospital blood bank reception and emergency department"
                    referrerPolicy="no-referrer"
                    onError={() => setHospitalImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm text-neutral-500">
                    Hospital Blood Bank Care
                  </div>
                )}
              </div>
              <div className="p-5 space-y-3">
                <h3 className="font-display font-bold text-lg text-[#252525]">
                  Need Blood Urgently?
                </h3>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  Post an emergency request with hospital ward details and 6-digit PIN code.
                  Compatible donors in the city receive instant alerts.
                </p>
                <div className="space-y-2 pt-1 text-xs text-neutral-600">
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0" aria-hidden="true" />
                    <span>Instant matching across compatible blood groups</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#C62828] shrink-0" aria-hidden="true" />
                    <span>Real-time pledge tracking in IST</span>
                  </p>
                </div>
                <Link
                  to="/emergency-requests?create=true"
                  className="mt-2 block w-full text-center px-4 py-2.5 rounded-lg bg-[#D32F2F] text-white text-sm font-semibold hover:bg-[#8E0000] transition-colors"
                >
                  Submit Emergency Request
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
