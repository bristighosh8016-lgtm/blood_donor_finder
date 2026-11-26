import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Droplet, ShieldCheck } from 'lucide-react';
import { IndiaLocationSelector } from '../components/IndiaLocationSelector';
import { useAuth } from '../context/AuthContext';
import {
  DEFAULT_DEMO_LOCATION,
  isValidIndianMobile,
  isValidIndianPin,
} from '../data/indiaLocations';
import {
  BLOOD_GROUPS,
  type BloodGroup,
  type DonorGender,
  type DonorProfile,
  type IndianLocation,
  type UserAccount,
} from '../types/blood';

export function BecomeDonorPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user, donorProfile, setSession, updateDonorProfile, apiFetch } =
    useAuth();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [password, setPassword] = useState('');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(donorProfile?.bloodGroup || 'O+');
  const [age, setAge] = useState<number>(donorProfile?.age || 25);
  const [gender, setGender] = useState<DonorGender>(donorProfile?.gender || 'Prefer not to say');
  const [weightKg, setWeightKg] = useState<number>(donorProfile?.weightKg || 64);
  const [lastDonationDate, setLastDonationDate] = useState<string>(
    donorProfile?.lastDonationDate ? donorProfile.lastDonationDate.slice(0, 10) : ''
  );
  const [isAvailable, setIsAvailable] = useState<boolean>(donorProfile?.isAvailable ?? true);
  const [medicalNotes, setMedicalNotes] = useState(donorProfile?.medicalNotes || '');
  const [location, setLocation] = useState<Partial<IndianLocation>>(
    donorProfile?.location || DEFAULT_DEMO_LOCATION
  );

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (age < 18 || age > 65) {
      setError('Per Indian NBTC guidelines, blood donors must be between 18 and 65 years old.');
      return;
    }
    if (weightKg < 45) {
      setError('Per Indian NBTC guidelines, donor body weight must be at least 45 kg.');
      return;
    }
    if (!location.state || !location.district || !location.city || !location.area) {
      setError('Please select your State/UT, District, City, and Area.');
      return;
    }
    if (!location.pincode || !isValidIndianPin(location.pincode)) {
      setError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    setSubmitting(true);
    try {
      if (isAuthenticated) {
        const res = await apiFetch<{ donorProfile: DonorProfile }>('/api/donors/me', {
          method: 'PATCH',
          body: JSON.stringify({
            fullName,
            bloodGroup,
            age,
            gender,
            weightKg,
            location,
            lastDonationDate: lastDonationDate || null,
            medicalNotes,
            isAvailable,
          }),
        });
        updateDonorProfile(res.donorProfile);
        navigate('/dashboard');
      } else {
        if (!isValidIndianMobile(phone)) {
          setError('Please enter a valid 10-digit Indian mobile number (+91).');
          setSubmitting(false);
          return;
        }
        if (password.length < 8) {
          setError('Please choose a password of at least 8 characters.');
          setSubmitting(false);
          return;
        }
        const res = await apiFetch<{
          token: string;
          user: UserAccount;
          donorProfile: DonorProfile | null;
        }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            fullName,
            email,
            phone,
            password,
            role: 'donor',
            registerAsDonor: true,
            bloodGroup,
            age,
            gender,
            weightKg,
            location,
            lastDonationDate: lastDonationDate || null,
            medicalNotes,
            isAvailable,
          }),
        });
        setSession(res.token, res.user, res.donorProfile);
        navigate('/dashboard');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="font-display font-extrabold text-3xl text-[#252525] tracking-tight">
          Become a Voluntary Blood Donor (India)
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-neutral-600">
          Join the national voluntary registry so nearby patients and Indian hospitals can reach
          you during urgent medical emergencies.
        </p>
      </div>

      {/* NBTC Eligibility Overview */}
      <section className="bg-white rounded-xl border border-neutral-200 p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#C62828] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>Age &amp; Weight</span>
          </p>
          <p className="text-sm text-neutral-700">
            Indian citizens aged 18–65 years weighing at least 45 kg with normal haemoglobin
            (&ge; 12.5 g/dL).
          </p>
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#C62828] flex items-center gap-1.5">
            <Droplet className="w-4 h-4" />
            <span>Donation Interval</span>
          </p>
          <p className="text-sm text-neutral-700">
            Minimum 90 days (3 months) gap since your last whole-blood donation.
          </p>
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#2E7D32] flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>Voluntary &amp; ₹0</span>
          </p>
          <p className="text-sm text-neutral-700">
            Strictly voluntary, unpaid donation in compliance with NBTC India standards.
          </p>
        </div>
      </section>

      {/* Registration Form */}
      <section className="bg-white rounded-xl border border-neutral-200 p-6 sm:p-8">
        <h2 className="font-display font-bold text-xl text-[#252525] mb-6">
          {isAuthenticated ? 'Activate or Update Donor Profile' : 'Donor Registration Details'}
        </h2>

        {error && (
          <div className="mb-6 p-3.5 rounded-lg bg-[#D32F2F]/10 border border-[#D32F2F]/25 text-sm text-[#D32F2F]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {!isAuthenticated && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Anirban Roy"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.in"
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
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9832145670"
                    className="w-full rounded-r-lg border border-neutral-300 px-3 py-2.5 text-sm font-mono tabular-nums focus:border-[#C62828] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Create Password (min 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-2 border-t border-neutral-200">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Blood Group
              </label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm bg-white font-semibold"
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
                Age (18–65 yrs)
              </label>
              <input
                type="number"
                min={18}
                max={65}
                required
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Gender (Optional)
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as DonorGender)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm bg-white"
              >
                <option value="Prefer not to say">Prefer not to say</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Weight (kg, min 45)
              </label>
              <input
                type="number"
                min={45}
                max={180}
                required
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Last Donation Date
              </label>
              <input
                type="date"
                value={lastDonationDate}
                onChange={(e) => setLastDonationDate(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-neutral-200">
            <h3 className="text-xs font-semibold text-neutral-700 mb-3">
              Indian Location (State/UT → District → City → Area → 6-Digit PIN)
            </h3>
            <IndiaLocationSelector value={location} onChange={setLocation} showAddressField />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Availability &amp; Coordination Notes (Optional)
              </label>
              <input
                type="text"
                value={medicalNotes}
                onChange={(e) => setMedicalNotes(e.target.value)}
                placeholder="e.g. Available after 6 PM near City Centre Durgapur"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Current Availability Status
              </label>
              <select
                value={isAvailable ? 'available' : 'unavailable'}
                onChange={(e) => setIsAvailable(e.target.value === 'available')}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm bg-white"
              >
                <option value="available">Available to Donate</option>
                <option value="unavailable">Temporarily Unavailable</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 rounded-lg bg-[#C62828] text-white text-sm font-semibold hover:bg-[#8E0000] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? 'Saving Profile…'
                : isAuthenticated
                  ? 'Save Donor Profile'
                  : 'Complete Donor Registration'}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
