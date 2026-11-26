import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  type DonorProfile,
  type IndianLocation,
  type UserAccount,
  type UserRole,
} from '../types/blood';

export function LoginPage() {
  const navigate = useNavigate();
  const { setSession, apiFetch } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch<{
        token: string;
        user: UserAccount;
        donorProfile: DonorProfile | null;
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      setSession(data.token, data.user, data.donorProfile);
      navigate(data.user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLogin(email, password);
  };

  return (
    <main className="max-w-md mx-auto px-4 py-12 space-y-6">
      <div className="bg-white rounded-xl border border-neutral-200 p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="font-display font-extrabold text-2xl text-[#252525]">
            Sign In to Blood Donor Finder
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Manage your donor availability, pledges, and emergency blood requests.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-[#D32F2F]/10 border border-[#D32F2F]/25 text-xs text-[#D32F2F]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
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
            <label className="block text-xs font-medium text-neutral-700 mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-[#C62828] text-white text-sm font-semibold hover:bg-[#8E0000] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Signing In…' : 'Sign In'}
          </button>
        </form>

        {/* Quick Demo Accounts for India */}
        <div className="pt-5 border-t border-neutral-200 space-y-2.5">
          <p className="text-xs font-semibold text-neutral-700">
            Quick Demo Accounts (India)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => performLogin('arjun.sen@example.in', 'Password@123')}
              className="p-2.5 rounded-lg border border-neutral-200 bg-[#F8F9FA] hover:border-[#C62828] text-left transition-colors cursor-pointer"
            >
              <p className="text-xs font-bold text-[#252525]">Arjun Sen (O+)</p>
              <p className="text-[11px] text-neutral-500">Donor · Durgapur</p>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => performLogin('care@missiondurgapur.in', 'Password@123')}
              className="p-2.5 rounded-lg border border-neutral-200 bg-[#F8F9FA] hover:border-[#C62828] text-left transition-colors cursor-pointer"
            >
              <p className="text-xs font-bold text-[#252525]">Mission Hospital</p>
              <p className="text-[11px] text-neutral-500">Coordinator · 713212</p>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => performLogin('admin@blooddonorfinder.in', 'Password@123')}
              className="p-2.5 rounded-lg border border-neutral-200 bg-[#F8F9FA] hover:border-[#C62828] text-left transition-colors cursor-pointer"
            >
              <p className="text-xs font-bold text-[#252525]">Admin Console</p>
              <p className="text-[11px] text-neutral-500">Platform Admin</p>
            </button>
          </div>
        </div>

        <p className="text-xs text-center text-neutral-600">
          New to the platform?{' '}
          <Link to="/register" className="font-semibold text-[#C62828] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { setSession, apiFetch } = useAuth();

  const [role, setRole] = useState<UserRole>('donor');
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // Donor fields
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [age, setAge] = useState(26);
  const [weightKg, setWeightKg] = useState(65);
  const [location, setLocation] = useState<Partial<IndianLocation>>(DEFAULT_DEMO_LOCATION);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isValidIndianMobile(phone)) {
      setError('Enter a valid 10-digit Indian mobile number (+91).');
      return;
    }
    if (role === 'donor') {
      if (!location.state || !location.district || !location.city || !location.area) {
        setError('Please select State, District, City, and Area.');
        return;
      }
      if (!location.pincode || !isValidIndianPin(location.pincode)) {
        setError('Please enter a valid 6-digit Indian PIN code.');
        return;
      }
    }

    setSubmitting(true);
    try {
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
          role,
          organization: role === 'hospital' ? organization : undefined,
          registerAsDonor: role === 'donor',
          bloodGroup,
          age,
          weightKg,
          location,
        }),
      });
      setSession(res.token, res.user, res.donorProfile);
      navigate('/dashboard');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <div className="bg-white rounded-xl border border-neutral-200 p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="font-display font-extrabold text-2xl text-[#252525]">
            Register – Blood Donor Finder India
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Create a Donor, Family Requester, or Indian Hospital Coordinator account.
          </p>
        </div>

        {/* Account Type Selector */}
        <div className="grid grid-cols-3 gap-2 p-1 rounded-lg bg-[#F8F9FA] border border-neutral-200">
          {[
            { id: 'donor' as UserRole, label: 'Blood Donor' },
            { id: 'requester' as UserRole, label: 'Patient / Family' },
            { id: 'hospital' as UserRole, label: 'Hospital / Blood Bank' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRole(item.id)}
              className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                role === item.id
                  ? 'bg-white text-[#C62828] border border-neutral-200'
                  : 'text-neutral-600 hover:text-[#252525]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-[#D32F2F]/10 border border-[#D32F2F]/25 text-xs text-[#D32F2F]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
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
                placeholder="Full name"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Indian Mobile (+91)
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
                  className="w-full rounded-r-lg border border-neutral-300 px-3 py-2.5 text-sm font-mono tabular-nums"
                />
              </div>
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
                className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          {role === 'hospital' && (
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Hospital / Blood Centre Name
              </label>
              <input
                type="text"
                required
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="e.g. Durgapur Steel Plant Hospital Blood Bank"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm"
              />
            </div>
          )}

          {role === 'donor' && (
            <div className="space-y-4 pt-4 border-t border-neutral-200">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                    Age (18–65)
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
                    Weight (kg, &ge; 45)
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
              </div>

              <IndiaLocationSelector value={location} onChange={setLocation} />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-lg bg-[#C62828] text-white text-sm font-semibold hover:bg-[#8E0000] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Creating Account…' : 'Create Account'}
          </button>
        </form>

        <p className="text-xs text-center text-neutral-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#C62828] hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </main>
  );
}
