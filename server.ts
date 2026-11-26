import 'dotenv/config';
import bcrypt from 'bcryptjs';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  DEFAULT_DEMO_LOCATION,
  findLocalPinMatch,
  haversineDistanceKm,
  INDIA_STATES_AND_UTS,
  isValidIndianMobile,
  isValidIndianPin,
  lookupCoordinates,
  normalizeIndianMobile,
} from './src/data/indiaLocations.ts';
import {
  BLOOD_GROUPS,
  COMPATIBLE_DONORS_FOR_RECIPIENT,
  type AccountReport,
  type AdminDashboardData,
  type BloodGroup,
  type BloodRequest,
  type DonorGender,
  type DonorPrivacyPreferences,
  type DonorProfile,
  type DonorResponseItem,
  type IndianLocation,
  type NotificationRecord,
  type PlatformStats,
  type RequestStatus,
  type ResponseStatus,
  type UrgencyLevel,
  type UserRole,
} from './src/types/blood.ts';
import { db } from './server/db.ts';
import {
  optionalAuth,
  requireAuth,
  requireRole,
  signAuthToken,
  type AuthenticatedRequest,
} from './server/middleware/auth.ts';
import {
  AppError,
  asyncHandler,
  errorHandler,
  notFoundHandler,
} from './server/middleware/errorHandler.ts';
import {
  corsConfig,
  createRateLimiter,
  sanitizeInputs,
} from './server/middleware/rateLimiter.ts';
import {
  createInAppNotification,
  dispatchEmailNotification,
  dispatchIndianSmsNotification,
} from './server/services/notifications.ts';

function asString(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
}

function isBloodGroup(val: string): val is BloodGroup {
  return (BLOOD_GROUPS as readonly string[]).includes(val);
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function maskIndianMobile(phone10: string): string {
  const clean = normalizeIndianMobile(phone10);
  if (clean.length !== 10) return '+91 ••••• •••••';
  return `+91 ••••• ${clean.slice(5)}`;
}

function sanitizePublicDonor(
  donor: DonorProfile,
  activeUserIds?: Set<string>
): DonorProfile | null {
  if (activeUserIds && !activeUserIds.has(donor.userId)) {
    return null;
  }
  const priv = donor.privacyPreferences || {
    allowDirectContact: true,
    showPhoneWithConsent: false,
    showLastDonationDate: true,
  };
  return {
    ...donor,
    // Protect private contact fields in public search listings
    phone: undefined,
    email: undefined,
    maskedPhone: priv.showPhoneWithConsent
      ? maskIndianMobile(donor.phone || '')
      : '+91 Protected (Request via Alert)',
    lastDonationDate: priv.showLastDonationDate ? donor.lastDonationDate : null,
    location: {
      ...donor.location,
      address: undefined, // Keep exact street address private on public directory
    },
  };
}

function validateProfilePicture(pic: unknown): string {
  if (typeof pic !== 'string' || !pic.trim()) return '';
  const trimmed = pic.trim();
  // Allow only safe PNG/JPEG/WEBP data URIs under ~220KB
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    if (trimmed.length > 300_000) {
      throw new AppError('Profile image must be smaller than 200 KB.', 400);
    }
    return trimmed;
  }
  throw new AppError('Profile picture must be a valid PNG, JPEG, or WebP image.', 400);
}

function parseLocation(input: unknown, allowMissingCoordinates = false): IndianLocation | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;
  const state = asString(raw.state);
  const district = asString(raw.district);
  const city = asString(raw.city);
  const area = asString(raw.area);
  const pincode = asString(raw.pincode);
  const address = asString(raw.address).slice(0, 240);

  if (!state || !district || !city || !area || !isValidIndianPin(pincode)) {
    return null;
  }

  let lat: number | null =
    typeof raw.lat === 'number' && Number.isFinite(raw.lat) ? raw.lat : null;
  let lng: number | null =
    typeof raw.lng === 'number' && Number.isFinite(raw.lng) ? raw.lng : null;

  if (lat === null || lng === null) {
    const matchedPin = findLocalPinMatch(pincode);
    if (matchedPin) {
      lat = matchedPin.lat;
      lng = matchedPin.lng;
    } else if (!allowMissingCoordinates) {
      const coords = lookupCoordinates(state, district, city, area, pincode);
      lat = coords.lat;
      lng = coords.lng;
    }
  }

  return {
    country: 'India',
    state,
    district,
    city,
    area,
    pincode,
    address: address || `${area}, ${city}, ${state}`,
    lat,
    lng,
  };
}

async function startServer() {
  await db.init();

  const app = express();
  const PORT = 3000;

  app.set('trust proxy', 1);
  app.use(corsConfig);
  app.use(express.json({ limit: '1mb' }));
  app.use(sanitizeInputs);

  const authRateLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 25,
    message: 'Too many authentication attempts. Please try again in 1 minute.',
  });

  const apiRateLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 180,
  });

  app.use('/api/', apiRateLimiter);

  // Enforce active user check helper
  const requireActiveUser = async (req: AuthenticatedRequest) => {
    const user = await db.findUserById(req.auth!.userId);
    if (!user || !user.isActive) {
      throw new AppError(
        'Your account is inactive or deactivated. Contact an administrator.',
        403,
        'ACCOUNT_INACTIVE'
      );
    }
    return user;
  };

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'Blood Donor Finder – India',
      timezone: 'Asia/Kolkata',
      storage: db.getMode(),
    });
  });

  // India Location Directory APIs
  app.get('/api/locations/states', (_req, res) => {
    res.json({
      country: 'India',
      totalStatesAndUTs: INDIA_STATES_AND_UTS.length,
      states: INDIA_STATES_AND_UTS.map((s) => ({
        name: s.name,
        type: s.type,
        code: s.code,
        districtsCount: s.districts.length,
      })),
    });
  });

  app.get('/api/locations/districts', (req, res) => {
    const stateName = asString(req.query.state);
    const st = INDIA_STATES_AND_UTS.find(
      (s) => s.name.toLowerCase() === stateName.toLowerCase()
    );
    if (!st) {
      res.json({ districts: [] });
      return;
    }
    res.json({
      state: st.name,
      districts: st.districts.map((d) => ({ name: d.name, cities: d.cities })),
    });
  });

  app.get(
    '/api/locations/pincode/:pin',
    asyncHandler(async (req, res) => {
      const pin = asString(req.params.pin);
      if (!isValidIndianPin(pin)) {
        throw new AppError('PIN code must be a valid 6-digit Indian postal code.', 400, 'INVALID_PIN');
      }

      const localMatch = findLocalPinMatch(pin);
      if (localMatch) {
        res.json({
          source: 'local_india_directory',
          ...localMatch,
          areas: [localMatch.area],
        });
        return;
      }

      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3500);
        const resp = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
          signal: controller.signal,
        });
        clearTimeout(timeout);

        if (resp.ok) {
          const payload = (await resp.json()) as Array<{
            Status?: string;
            PostOffice?: Array<{
              Name: string;
              District: string;
              State: string;
              Block?: string;
            }>;
          }>;
          const first = payload?.[0];
          if (first?.Status === 'Success' && first.PostOffice && first.PostOffice.length > 0) {
            const po = first.PostOffice[0];
            const stateMatch =
              INDIA_STATES_AND_UTS.find(
                (s) => s.name.toLowerCase() === po.State.toLowerCase()
              )?.name || po.State;
            const cityName = po.Block && po.Block !== 'NA' ? po.Block : po.District;
            // Do not invent exact locality coordinates if city is outside preset directory
            res.json({
              source: 'india_post_api',
              country: 'India',
              state: stateMatch,
              district: po.District,
              city: cityName,
              area: po.Name,
              pincode: pin,
              areas: first.PostOffice.map((p) => p.Name),
              lat: null,
              lng: null,
            });
            return;
          }
        }
      } catch {
        // Fallback gracefully
      }

      throw new AppError(
        `No postal locality found for PIN ${pin}. You can enter State, District, City, and Area manually.`,
        404,
        'PIN_NOT_FOUND'
      );
    })
  );

  // Live India platform stats
  app.get(
    '/api/locations/stats',
    asyncHandler(async (_req, res) => {
      const [users, donors, requests] = await Promise.all([
        db.listUsers(),
        db.listDonors(),
        db.listRequests(),
      ]);
      const activeUserIds = new Set(users.filter((u) => u.isActive).map((u) => u.id));
      const activeDonors = donors.filter((d) => activeUserIds.has(d.userId));

      const bloodGroupCounts = BLOOD_GROUPS.reduce(
        (acc, bg) => {
          acc[bg] = activeDonors.filter((d) => d.bloodGroup === bg && d.isAvailable).length;
          return acc;
        },
        {} as Record<BloodGroup, number>
      );

      const cities = new Set(activeDonors.map((d) => `${d.location.city}, ${d.location.state}`));
      const states = new Set(activeDonors.map((d) => d.location.state));

      const stats: PlatformStats = {
        totalDonors: activeDonors.length,
        availableDonors: activeDonors.filter((d) => d.isAvailable).length,
        openRequests: requests.filter(
          (r) => r.status === 'Open' || r.status === 'Partially Fulfilled'
        ).length,
        criticalRequests: requests.filter(
          (r) =>
            (r.status === 'Open' || r.status === 'Partially Fulfilled') &&
            r.urgency === 'Critical'
        ).length,
        citiesCovered: cities.size,
        statesCovered: states.size,
        bloodGroupCounts,
      };

      res.json(stats);
    })
  );

  // Register user (and optionally donor profile)
  app.post(
    '/api/auth/register',
    authRateLimiter,
    asyncHandler(async (req, res) => {
      const body = req.body as Record<string, unknown>;
      const fullName = asString(body.fullName);
      const email = asString(body.email).toLowerCase();
      const rawPhone = asString(body.phone);
      const password = typeof body.password === 'string' ? body.password : '';
      const roleRaw = asString(body.role);
      const organization = asString(body.organization);

      if (fullName.length < 2 || fullName.length > 80) {
        throw new AppError('Please provide your full name (2–80 characters).', 400);
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new AppError('Please enter a valid email address.', 400);
      }
      if (!isValidIndianMobile(rawPhone)) {
        throw new AppError(
          'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
          400
        );
      }
      if (password.length < 8) {
        throw new AppError('Password must be at least 8 characters long.', 400);
      }

      // Never allow self-assigning admin role via public registration
      const role: UserRole =
        roleRaw === 'hospital' || roleRaw === 'requester' ? roleRaw : 'donor';

      const existing = await db.findUserByEmail(email);
      if (existing) {
        throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
      }

      const phone = normalizeIndianMobile(rawPhone);
      const passwordHash = await bcrypt.hash(password, 10);
      const userId = makeId('usr');
      const createdAt = new Date().toISOString();

      let donorProfile: DonorProfile | null = null;
      if (role === 'donor' || body.registerAsDonor === true) {
        const bg = asString(body.bloodGroup);
        if (!isBloodGroup(bg)) {
          throw new AppError('Please select a valid ABO/Rh blood group.', 400);
        }
        const age = Number(body.age);
        const weightKg = Number(body.weightKg);
        if (!Number.isFinite(age) || age < 18 || age > 65) {
          throw new AppError(
            'Per Indian NBTC blood donation guidelines, donor age must be between 18 and 65 years.',
            400
          );
        }
        if (!Number.isFinite(weightKg) || weightKg < 45) {
          throw new AppError(
            'Per Indian NBTC blood donation guidelines, donor weight must be at least 45 kg.',
            400
          );
        }
        const location = parseLocation(body.location, true);
        if (!location) {
          throw new AppError(
            'Please complete State, District, City, Area, and a valid 6-digit Indian PIN code.',
            400
          );
        }

        const genderRaw = asString(body.gender);
        const validGenders: DonorGender[] = ['Male', 'Female', 'Other', 'Prefer not to say'];
        const gender: DonorGender = validGenders.includes(genderRaw as DonorGender)
          ? (genderRaw as DonorGender)
          : 'Prefer not to say';

        donorProfile = {
          id: makeId('dnr'),
          userId,
          fullName,
          bloodGroup: bg,
          phone,
          countryCode: '+91',
          email,
          age,
          gender,
          weightKg,
          profilePicture: validateProfilePicture(body.profilePicture),
          privacyPreferences: {
            allowDirectContact: true,
            showPhoneWithConsent: false,
            showLastDonationDate: true,
          },
          location,
          isAvailable: body.isAvailable !== false,
          lastDonationDate: asString(body.lastDonationDate) || null,
          totalDonations: Number.isFinite(Number(body.totalDonations))
            ? Math.max(0, Number(body.totalDonations))
            : 0,
          donationHistory: [],
          verified: true,
          medicalNotes: asString(body.medicalNotes).slice(0, 240),
          createdAt,
          updatedAt: createdAt,
        };
      }

      const user = await db.createUser({
        id: userId,
        fullName,
        email,
        phone,
        countryCode: '+91',
        passwordHash,
        role,
        isActive: true,
        organization: organization || undefined,
        createdAt,
        updatedAt: createdAt,
      });

      if (donorProfile) {
        await db.upsertDonorProfile(donorProfile);
      }

      const inAppWelcome = createInAppNotification({
        userId: user.id,
        recipientLabel: user.fullName,
        type: 'welcome',
        subject: 'Welcome to Blood Donor Finder – India',
        message: `Namaste ${fullName}, your ${role} account is active. Keep your availability and Indian PIN code updated to help save lives.`,
      });
      const emailWelcome = await dispatchEmailNotification(
        email,
        'Welcome to Blood Donor Finder – India',
        `Namaste ${fullName}, your Blood Donor Finder – India account is active (${role}).`,
        user.id
      );
      await db.addNotifications([inAppWelcome, emailWelcome]);

      const token = signAuthToken({ userId: user.id, email: user.email, role: user.role });
      res.status(201).json({ token, user, donorProfile });
    })
  );

  // Login
  app.post(
    '/api/auth/login',
    authRateLimiter,
    asyncHandler(async (req, res) => {
      const body = req.body as Record<string, unknown>;
      const email = asString(body.email).toLowerCase();
      const password = typeof body.password === 'string' ? body.password : '';

      if (!email || !password) {
        throw new AppError('Email and password are required.', 400);
      }

      const stored = await db.findUserByEmail(email);
      if (!stored) {
        throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
      }
      if (stored.isActive === false) {
        throw new AppError(
          'This account has been deactivated by an administrator.',
          403,
          'ACCOUNT_INACTIVE'
        );
      }

      const ok = await bcrypt.compare(password, stored.passwordHash);
      if (!ok) {
        throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
      }

      const user = await db.findUserById(stored.id);
      const donorProfile = await db.findDonorByUserId(stored.id);
      const token = signAuthToken({ userId: stored.id, email: stored.email, role: stored.role });

      res.json({ token, user, donorProfile });
    })
  );

  // Current authenticated user
  app.get(
    '/api/auth/me',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const user = await requireActiveUser(req);
      const donorProfile = await db.findDonorByUserId(user.id);
      res.json({ user, donorProfile });
    })
  );

  // Account Settings: update user mobile / name / password / self-deactivate
  app.patch(
    '/api/account/settings',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const user = await requireActiveUser(req);
      const body = req.body as Record<string, unknown>;
      const updates: Parameters<typeof db.updateUserById>[1] = {};

      if (typeof body.fullName === 'string' && body.fullName.trim().length >= 2) {
        updates.fullName = body.fullName.trim().slice(0, 80);
      }
      if (typeof body.phone === 'string' && body.phone.trim()) {
        if (!isValidIndianMobile(body.phone)) {
          throw new AppError('Enter a valid 10-digit Indian mobile number (+91).', 400);
        }
        updates.phone = normalizeIndianMobile(body.phone);
      }
      if (typeof body.newPassword === 'string' && body.newPassword) {
        const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
        const stored = await db.findStoredUserById(user.id);
        if (!stored || !(await bcrypt.compare(currentPassword, stored.passwordHash))) {
          throw new AppError('Current password is incorrect.', 400);
        }
        if (body.newPassword.length < 8) {
          throw new AppError('New password must be at least 8 characters.', 400);
        }
        updates.passwordHash = await bcrypt.hash(body.newPassword, 10);
      }
      if (body.deactivateAccount === true) {
        updates.isActive = false;
      }

      const updatedUser = await db.updateUserById(user.id, updates);
      const donorProfile = await db.findDonorByUserId(user.id);
      res.json({ user: updatedUser, donorProfile });
    })
  );

  // Search Donors across India (protects contact details & never invents missing coordinates)
  app.get(
    '/api/donors',
    optionalAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const bloodGroupParam = asString(req.query.bloodGroup);
      const includeCompatible = req.query.compatible === 'true';
      const state = asString(req.query.state);
      const district = asString(req.query.district);
      const city = asString(req.query.city);
      const area = asString(req.query.area);
      const pincode = asString(req.query.pincode);
      const availableOnly = req.query.availableOnly;
      const sortBy = asString(req.query.sortBy) || 'distance';
      const maxDistanceKm = Number(req.query.maxDistanceKm || 0);
      const page = Math.max(1, Number(req.query.page || 1));
      const limit = Math.min(50, Math.max(1, Number(req.query.limit || 8)));

      const refLat = req.query.lat ? Number(req.query.lat) : null;
      const refLng = req.query.lng ? Number(req.query.lng) : null;

      let searchCoords: { lat: number; lng: number } | null = null;
      if (refLat !== null && refLng !== null && Number.isFinite(refLat) && Number.isFinite(refLng)) {
        searchCoords = { lat: refLat, lng: refLng };
      } else if (state || city || area || pincode) {
        const pinMatch = pincode ? findLocalPinMatch(pincode) : null;
        if (pinMatch) {
          searchCoords = { lat: pinMatch.lat, lng: pinMatch.lng };
        } else if (state || city) {
          searchCoords = lookupCoordinates(
            state || undefined,
            district || undefined,
            city || undefined,
            area || undefined,
            pincode || undefined
          );
        }
      } else {
        searchCoords = { lat: DEFAULT_DEMO_LOCATION.lat, lng: DEFAULT_DEMO_LOCATION.lng };
      }

      const [users, rawDonors] = await Promise.all([db.listUsers(), db.listDonors()]);
      const activeUserIds = new Set(users.filter((u) => u.isActive).map((u) => u.id));

      let donors = rawDonors
        .map((d) => sanitizePublicDonor(d, activeUserIds))
        .filter((d): d is DonorProfile => d !== null);

      if (availableOnly === 'true') {
        donors = donors.filter((d) => d.isAvailable);
      } else if (availableOnly === 'false') {
        donors = donors.filter((d) => !d.isAvailable);
      }

      if (bloodGroupParam && isBloodGroup(bloodGroupParam)) {
        if (includeCompatible) {
          const compatibleSet = COMPATIBLE_DONORS_FOR_RECIPIENT[bloodGroupParam];
          donors = donors.filter((d) => compatibleSet.includes(d.bloodGroup));
        } else {
          donors = donors.filter((d) => d.bloodGroup === bloodGroupParam);
        }
      }

      if (state) {
        donors = donors.filter((d) => d.location.state.toLowerCase() === state.toLowerCase());
      }
      if (district) {
        donors = donors.filter(
          (d) => d.location.district.toLowerCase() === district.toLowerCase()
        );
      }
      if (city) {
        donors = donors.filter((d) => d.location.city.toLowerCase().includes(city.toLowerCase()));
      }
      if (area) {
        donors = donors.filter((d) => d.location.area.toLowerCase().includes(area.toLowerCase()));
      }
      if (pincode) {
        donors = donors.filter((d) => d.location.pincode === pincode);
      }

      const withDistance = donors
        .map((d) => {
          const hasCoords =
            searchCoords !== null &&
            typeof d.location.lat === 'number' &&
            typeof d.location.lng === 'number';
          return {
            ...d,
            distanceKm: hasCoords
              ? haversineDistanceKm(
                  searchCoords!.lat,
                  searchCoords!.lng,
                  d.location.lat!,
                  d.location.lng!
                )
              : null,
          };
        })
        .filter((d) => {
          if (!maxDistanceKm || maxDistanceKm <= 0) return true;
          if (d.distanceKm === null) return false;
          return d.distanceKm <= maxDistanceKm;
        });

      if (sortBy === 'availability') {
        withDistance.sort((a, b) => {
          if (a.isAvailable !== b.isAvailable) return a.isAvailable ? -1 : 1;
          return (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999);
        });
      } else if (sortBy === 'donations') {
        withDistance.sort((a, b) => b.totalDonations - a.totalDonations);
      } else {
        withDistance.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
      }

      const total = withDistance.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const safePage = Math.min(page, totalPages);
      const offset = (safePage - 1) * limit;
      const paginated = withDistance.slice(offset, offset + limit);

      res.json({
        donors: paginated,
        allMatched: withDistance
          .filter((d) => typeof d.location.lat === 'number' && typeof d.location.lng === 'number')
          .map((d) => ({
            id: d.id,
            fullName: d.fullName,
            bloodGroup: d.bloodGroup,
            isAvailable: d.isAvailable,
            distanceKm: d.distanceKm,
            location: d.location,
          })),
        center: searchCoords || {
          lat: DEFAULT_DEMO_LOCATION.lat,
          lng: DEFAULT_DEMO_LOCATION.lng,
        },
        total,
        page: safePage,
        limit,
        totalPages,
      });
    })
  );

  // View individual Donor Profile (privacy protected)
  app.get(
    '/api/donors/:id',
    optionalAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const donorId = asString(req.params.id);
      const donor = await db.findDonorById(donorId);
      if (!donor) {
        throw new AppError('Donor profile not found.', 404);
      }
      const isOwnerOrAdmin =
        req.auth && (req.auth.userId === donor.userId || req.auth.role === 'admin');
      res.json({
        donor: isOwnerOrAdmin ? donor : sanitizePublicDonor(donor),
      });
    })
  );

  // Update authenticated donor profile, availability, location, mobile, picture, or privacy preferences
  app.patch(
    '/api/donors/me',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const user = await requireActiveUser(req);
      const existing = await db.findDonorByUserId(user.id);
      const body = req.body as Record<string, unknown>;
      const nowIso = new Date().toISOString();

      const nextName = asString(body.fullName) || user.fullName;
      let nextPhone = user.phone;
      if (typeof body.phone === 'string' && body.phone.trim()) {
        if (!isValidIndianMobile(body.phone)) {
          throw new AppError('Enter a valid 10-digit Indian mobile number (+91).', 400);
        }
        nextPhone = normalizeIndianMobile(body.phone);
      }

      if (nextName !== user.fullName || nextPhone !== user.phone) {
        await db.updateUserById(user.id, {
          fullName: nextName.length >= 2 ? nextName : user.fullName,
          phone: nextPhone,
        });
      }

      const validGenders: DonorGender[] = ['Male', 'Female', 'Other', 'Prefer not to say'];
      const genderRaw = asString(body.gender);
      const nextGender: DonorGender = validGenders.includes(genderRaw as DonorGender)
        ? (genderRaw as DonorGender)
        : existing?.gender || 'Prefer not to say';

      const nextPicture =
        body.profilePicture !== undefined
          ? validateProfilePicture(body.profilePicture)
          : existing?.profilePicture || '';

      const rawPriv =
        body.privacyPreferences && typeof body.privacyPreferences === 'object'
          ? (body.privacyPreferences as Partial<DonorPrivacyPreferences>)
          : null;
      const nextPrivacy: DonorPrivacyPreferences = {
        allowDirectContact:
          rawPriv?.allowDirectContact ?? existing?.privacyPreferences?.allowDirectContact ?? true,
        showPhoneWithConsent:
          rawPriv?.showPhoneWithConsent ?? existing?.privacyPreferences?.showPhoneWithConsent ?? false,
        showLastDonationDate:
          rawPriv?.showLastDonationDate ?? existing?.privacyPreferences?.showLastDonationDate ?? true,
      };

      if (!existing) {
        const bg = asString(body.bloodGroup);
        const location = parseLocation(body.location, true);
        const age = Number(body.age);
        const weightKg = Number(body.weightKg);
        if (
          !isBloodGroup(bg) ||
          !location ||
          !Number.isFinite(age) ||
          age < 18 ||
          age > 65 ||
          !Number.isFinite(weightKg) ||
          weightKg < 45
        ) {
          throw new AppError(
            'To activate donor profile, provide valid blood group, age (18–65), weight (>=45 kg), and Indian location with 6-digit PIN.',
            400
          );
        }
        const created = await db.upsertDonorProfile({
          id: makeId('dnr'),
          userId: user.id,
          fullName: nextName,
          bloodGroup: bg,
          phone: nextPhone,
          countryCode: '+91',
          email: user.email,
          age,
          gender: nextGender,
          weightKg,
          profilePicture: nextPicture,
          privacyPreferences: nextPrivacy,
          location,
          isAvailable: body.isAvailable !== false,
          lastDonationDate: asString(body.lastDonationDate) || null,
          totalDonations: 0,
          donationHistory: [],
          verified: true,
          medicalNotes: asString(body.medicalNotes).slice(0, 240),
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        res.json({ donorProfile: created });
        return;
      }

      const updatedLocation = body.location
        ? parseLocation(body.location, true)
        : existing.location;
      if (!updatedLocation) {
        throw new AppError('Invalid location or 6-digit Indian PIN code.', 400);
      }

      const bgRaw = asString(body.bloodGroup);
      const nextBg = bgRaw && isBloodGroup(bgRaw) ? bgRaw : existing.bloodGroup;
      const nextAge =
        body.age !== undefined && Number.isFinite(Number(body.age))
          ? Math.min(65, Math.max(18, Number(body.age)))
          : existing.age;
      const nextWeight =
        body.weightKg !== undefined && Number.isFinite(Number(body.weightKg))
          ? Math.max(45, Number(body.weightKg))
          : existing.weightKg;

      const nextLastDonation =
        body.lastDonationDate === null
          ? null
          : typeof body.lastDonationDate === 'string'
            ? body.lastDonationDate.trim() || null
            : existing.lastDonationDate;

      const updated: DonorProfile = {
        ...existing,
        fullName: nextName,
        phone: nextPhone,
        bloodGroup: nextBg,
        age: nextAge,
        gender: nextGender,
        weightKg: nextWeight,
        profilePicture: nextPicture,
        privacyPreferences: nextPrivacy,
        isAvailable:
          typeof body.isAvailable === 'boolean' ? body.isAvailable : existing.isAvailable,
        location: updatedLocation,
        lastDonationDate: nextLastDonation,
        totalDonations:
          typeof body.totalDonations === 'number' && body.totalDonations >= 0
            ? body.totalDonations
            : existing.totalDonations,
        medicalNotes:
          typeof body.medicalNotes === 'string'
            ? body.medicalNotes.trim().slice(0, 240)
            : existing.medicalNotes,
        updatedAt: nowIso,
      };

      const saved = await db.upsertDonorProfile(updated);
      res.json({ donorProfile: saved });
    })
  );

  // Record a new donation in donor's donationHistory
  app.post(
    '/api/donors/me/donations',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const user = await requireActiveUser(req);
      const body = req.body as Record<string, unknown>;
      const hospitalName = asString(body.hospitalName);
      const city = asString(body.city);
      const date = asString(body.date) || new Date().toISOString();
      const notes = asString(body.notes).slice(0, 200);

      if (hospitalName.length < 3 || city.length < 2) {
        throw new AppError('Please enter the hospital/blood bank name and Indian city.', 400);
      }

      const updated = await db.addDonationHistory(user.id, {
        id: makeId('hist'),
        date,
        hospitalName,
        city,
        units: Math.min(2, Math.max(1, Number(body.units) || 1)),
        notes,
      });
      if (!updated) {
        throw new AppError('Please activate your donor profile before logging donations.', 404);
      }
      res.status(201).json({ donorProfile: updated });
    })
  );

  // List Emergency Blood Requests
  app.get(
    '/api/requests',
    asyncHandler(async (req, res) => {
      const bloodGroup = asString(req.query.bloodGroup);
      const urgency = asString(req.query.urgency);
      const state = asString(req.query.state);
      const city = asString(req.query.city);
      const pincode = asString(req.query.pincode);
      const status = asString(req.query.status);

      let items = await db.listRequests();

      if (bloodGroup && isBloodGroup(bloodGroup)) {
        items = items.filter((r) => r.bloodGroup === bloodGroup);
      }
      if (urgency) {
        items = items.filter((r) => r.urgency === urgency);
      }
      if (state) {
        items = items.filter((r) => r.location.state.toLowerCase() === state.toLowerCase());
      }
      if (city) {
        items = items.filter((r) => r.location.city.toLowerCase().includes(city.toLowerCase()));
      }
      if (pincode) {
        items = items.filter((r) => r.location.pincode === pincode);
      }
      if (status) {
        items = items.filter((r) => r.status === status);
      }

      res.json({ requests: items, total: items.length });
    })
  );

  // Submit Emergency Blood Request (notifies compatible nearby donors via in-app + optional email/SMS)
  app.post(
    '/api/requests',
    optionalAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      if (req.auth) {
        await requireActiveUser(req);
      }
      const body = req.body as Record<string, unknown>;
      const patientName = asString(body.patientName);
      const contactName = asString(body.contactName);
      const rawPhone = asString(body.contactPhone);
      const contactEmail = asString(body.contactEmail).toLowerCase();
      const bloodGroup = asString(body.bloodGroup);
      const unitsRequired = Number(body.unitsRequired);
      const urgencyRaw = asString(body.urgency);
      const hospitalName = asString(body.hospitalName);
      const hospitalAddress = asString(body.hospitalAddress).slice(0, 240);
      const requiredBy = asString(body.requiredBy);
      const notes = asString(body.notes).slice(0, 400);
      const location = parseLocation(body.location, true);

      if (patientName.length < 2 || contactName.length < 2) {
        throw new AppError('Patient name and requester contact name are required.', 400);
      }
      if (!isValidIndianMobile(rawPhone)) {
        throw new AppError('Enter a valid 10-digit Indian mobile number (+91).', 400);
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
        throw new AppError('Enter a valid contact email address.', 400);
      }
      if (!isBloodGroup(bloodGroup)) {
        throw new AppError('Select a valid blood group.', 400);
      }
      if (!Number.isFinite(unitsRequired) || unitsRequired < 1 || unitsRequired > 20) {
        throw new AppError('Units required must be between 1 and 20.', 400);
      }
      if (hospitalName.length < 3) {
        throw new AppError('Please specify the Indian hospital or blood bank name.', 400);
      }
      if (!location) {
        throw new AppError(
          'Please select State, District, City, Area, and a valid 6-digit Indian PIN code.',
          400
        );
      }

      const urgency: UrgencyLevel =
        urgencyRaw === 'Critical' || urgencyRaw === 'Standard' ? urgencyRaw : 'Urgent';

      const nowIso = new Date().toISOString();
      const requestItem: BloodRequest = {
        id: makeId('req'),
        requesterUserId: req.auth?.userId ?? null,
        patientName,
        contactName,
        contactPhone: normalizeIndianMobile(rawPhone),
        countryCode: '+91',
        contactEmail,
        bloodGroup,
        unitsRequired,
        unitsFulfilled: 0,
        urgency,
        hospitalName,
        hospitalAddress:
          hospitalAddress || `${location.area}, ${location.city}, ${location.state}`,
        location,
        requiredBy: requiredBy || new Date(Date.now() + 8 * 3600 * 1000).toISOString(),
        notes,
        status: 'Open',
        responses: [],
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const created = await db.createRequest(requestItem);

      // Notify compatible available donors nearby (same city or state)
      const [users, allDonors] = await Promise.all([db.listUsers(), db.listDonors()]);
      const activeUserIds = new Set(users.filter((u) => u.isActive).map((u) => u.id));
      const compatibleGroups = COMPATIBLE_DONORS_FOR_RECIPIENT[bloodGroup];
      const matchedDonors = allDonors
        .filter(
          (d) =>
            activeUserIds.has(d.userId) &&
            d.isAvailable &&
            compatibleGroups.includes(d.bloodGroup) &&
            (d.location.city.toLowerCase() === location.city.toLowerCase() ||
              d.location.state.toLowerCase() === location.state.toLowerCase())
        )
        .slice(0, 8);

      const dispatched: NotificationRecord[] = [];
      for (const donor of matchedDonors) {
        dispatched.push(
          createInAppNotification({
            userId: donor.userId,
            recipientLabel: donor.fullName,
            type: 'compatible_request',
            subject: `Compatible ${bloodGroup} Emergency in ${location.city} (PIN ${location.pincode})`,
            message: `${hospitalName} needs ${unitsRequired} unit(s) of ${bloodGroup} blood for ${patientName} (${urgency} priority).`,
            relatedRequestId: created.id,
          })
        );
        if (donor.email) {
          dispatched.push(
            await dispatchEmailNotification(
              donor.email,
              `[${urgency}] ${bloodGroup} Blood Needed in ${location.city} (PIN ${location.pincode})`,
              `Emergency request at ${hospitalName}, ${location.area}, ${location.city} (${location.pincode}). Patient: ${patientName}, Units: ${unitsRequired}. Contact: ${contactName} (+91 ${requestItem.contactPhone}).`,
              donor.userId,
              created.id
            )
          );
        }
        if (donor.phone) {
          dispatched.push(
            await dispatchIndianSmsNotification(
              donor.phone,
              `[BDFIND] ${urgency}: ${unitsRequired}u ${bloodGroup} needed at ${hospitalName}, ${location.city} (${location.pincode}). Contact +91${requestItem.contactPhone}.`,
              donor.userId,
              created.id
            )
          );
        }
      }

      if (req.auth?.userId) {
        dispatched.push(
          createInAppNotification({
            userId: req.auth.userId,
            recipientLabel: contactName,
            type: 'request_created',
            subject: `Blood Request Published (${bloodGroup}) – ${hospitalName}`,
            message: `Your ${urgency} request for ${unitsRequired} unit(s) is live. ${matchedDonors.length} compatible donor(s) received in-app alerts.`,
            relatedRequestId: created.id,
          })
        );
      }

      dispatched.push(
        await dispatchEmailNotification(
          contactEmail,
          `Blood Request Published (${bloodGroup}) – ${hospitalName}`,
          `Your ${urgency} request for ${unitsRequired} unit(s) of ${bloodGroup} blood at ${hospitalName} (${location.city}, ${location.pincode}) is now live.`,
          req.auth?.userId ?? null,
          created.id
        )
      );

      await db.addNotifications(dispatched);

      res.status(201).json({
        request: created,
        notifiedDonorsCount: matchedDonors.length,
      });
    })
  );

  // Update Request Status (Owner, Hospital coordinator, or Admin) + notify requester & pledged donors
  app.patch(
    '/api/requests/:id/status',
    requireAuth,
    requireRole('donor', 'requester', 'hospital', 'admin'),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      await requireActiveUser(req);
      const id = asString(req.params.id);
      const nextStatus = asString((req.body as Record<string, unknown>).status) as RequestStatus;
      const allowedStatuses: RequestStatus[] = [
        'Open',
        'Partially Fulfilled',
        'Fulfilled',
        'Closed',
        'Cancelled',
      ];
      if (!allowedStatuses.includes(nextStatus)) {
        throw new AppError('Invalid request status.', 400);
      }

      const existing = await db.findRequestById(id);
      if (!existing) {
        throw new AppError('Blood request not found.', 404);
      }

      if (
        existing.requesterUserId &&
        existing.requesterUserId !== req.auth!.userId &&
        req.auth!.role !== 'hospital' &&
        req.auth!.role !== 'admin'
      ) {
        throw new AppError('Only the request creator can change this request status.', 403);
      }

      const updated = await db.updateRequestStatus(id, nextStatus);

      const alerts: NotificationRecord[] = [];
      if (existing.requesterUserId) {
        alerts.push(
          createInAppNotification({
            userId: existing.requesterUserId,
            recipientLabel: existing.contactName,
            type: 'request_status_changed',
            subject: `Request Status Updated: ${nextStatus}`,
            message: `Blood request for ${existing.patientName} (${existing.bloodGroup}) at ${existing.hospitalName} is now ${nextStatus}.`,
            relatedRequestId: existing.id,
          })
        );
      }
      for (const resp of existing.responses) {
        alerts.push(
          createInAppNotification({
            userId: resp.donorUserId,
            recipientLabel: resp.donorName,
            type: 'request_status_changed',
            subject: `Emergency Request ${nextStatus}`,
            message: `The ${existing.bloodGroup} request for ${existing.patientName} at ${existing.hospitalName} has been marked ${nextStatus}.`,
            relatedRequestId: existing.id,
          })
        );
      }
      await db.addNotifications(alerts);

      res.json({ request: updated });
    })
  );

  // Donor responds / pledges to an emergency blood request
  app.post(
    '/api/requests/:id/respond',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const user = await requireActiveUser(req);
      const id = asString(req.params.id);
      const existing = await db.findRequestById(id);
      if (!existing) {
        throw new AppError('Blood request not found.', 404);
      }
      if (
        existing.status === 'Closed' ||
        existing.status === 'Fulfilled' ||
        existing.status === 'Cancelled'
      ) {
        throw new AppError('This blood request is already fulfilled, closed, or cancelled.', 400);
      }

      const donor = await db.findDonorByUserId(user.id);
      const alreadyPledged = existing.responses.some((r) => r.donorUserId === user.id);
      if (alreadyPledged) {
        throw new AppError('You have already pledged to this blood request.', 409);
      }

      const body = req.body as Record<string, unknown>;
      const etaMinutes = Math.min(360, Math.max(5, Number(body.etaMinutes) || 30));
      const message = asString(body.message).slice(0, 240) || 'Available to donate. On my way.';
      const nowIso = new Date().toISOString();

      const responseItem: DonorResponseItem = {
        id: makeId('resp'),
        requestId: id,
        donorId: donor?.id || user.id,
        donorUserId: user.id,
        donorName: user.fullName,
        donorPhone: user.phone,
        donorBloodGroup: donor?.bloodGroup ?? existing.bloodGroup,
        donorCity: donor?.location.city ?? existing.location.city,
        etaMinutes,
        message,
        status: 'Pledged',
        responseDate: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const updated = await db.addDonorResponse(id, responseItem);

      const notifications: NotificationRecord[] = [];
      if (existing.requesterUserId) {
        notifications.push(
          createInAppNotification({
            userId: existing.requesterUserId,
            recipientLabel: existing.contactName,
            type: 'donor_response',
            subject: `Donor Responded: ${user.fullName} (${responseItem.donorBloodGroup})`,
            message: `${user.fullName} from ${responseItem.donorCity} pledged to donate for ${existing.patientName}. ETA: ${etaMinutes} mins.`,
            relatedRequestId: existing.id,
          })
        );
      }
      notifications.push(
        createInAppNotification({
          userId: user.id,
          recipientLabel: user.fullName,
          type: 'pledge_submitted',
          subject: `Donation Pledge Submitted (${existing.bloodGroup})`,
          message: `You pledged to donate for ${existing.patientName} at ${existing.hospitalName}.`,
          relatedRequestId: existing.id,
        })
      );

      notifications.push(
        await dispatchEmailNotification(
          existing.contactEmail,
          `Donor Pledged for ${existing.patientName} (${existing.bloodGroup})`,
          `${user.fullName} (${responseItem.donorBloodGroup}) from ${responseItem.donorCity} pledged to donate at ${existing.hospitalName}. Mobile: +91 ${user.phone}. ETA: ${etaMinutes} mins.`,
          existing.requesterUserId,
          existing.id
        )
      );
      notifications.push(
        await dispatchIndianSmsNotification(
          existing.contactPhone,
          `[BDFIND] Donor ${user.fullName} (${responseItem.donorBloodGroup}) pledged for ${existing.patientName}. Call +91${user.phone}. ETA ${etaMinutes}m.`,
          existing.requesterUserId,
          existing.id
        )
      );
      await db.addNotifications(notifications);

      res.status(201).json({ request: updated, response: responseItem });
    })
  );

  // Update donor response status (Requester, Hospital, or Admin) -> notifies donor!
  app.patch(
    '/api/responses/:responseId/status',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      await requireActiveUser(req);
      const responseId = asString(req.params.responseId);
      const nextStatus = asString((req.body as Record<string, unknown>).status) as ResponseStatus;
      const allowed: ResponseStatus[] = ['Pledged', 'Confirmed', 'Completed', 'Declined'];
      if (!allowed.includes(nextStatus)) {
        throw new AppError('Invalid donor response status.', 400);
      }

      const allResponses = await db.listAllResponses();
      const targetResp = allResponses.find((r) => r.id === responseId);
      if (!targetResp) {
        throw new AppError('Donor response not found.', 404);
      }

      const parentReq = await db.findRequestById(targetResp.requestId);
      if (
        parentReq &&
        parentReq.requesterUserId !== req.auth!.userId &&
        req.auth!.role !== 'hospital' &&
        req.auth!.role !== 'admin'
      ) {
        throw new AppError('Only the request owner or an administrator can update this response.', 403);
      }

      const updated = await db.updateResponseStatus(responseId, nextStatus);
      await db.addNotifications([
        createInAppNotification({
          userId: targetResp.donorUserId,
          recipientLabel: targetResp.donorName,
          type: 'response_status_changed',
          subject: `Donation Response ${nextStatus}`,
          message: `Your donation offer for ${parentReq?.patientName || 'blood request'} at ${parentReq?.hospitalName || 'hospital'} is now marked ${nextStatus}.`,
          relatedRequestId: targetResp.requestId,
        }),
      ]);

      res.json({ response: updated });
    })
  );

  // Consent-gated Connect with Donor (checks donor's allowDirectContact privacy preference)
  app.post(
    '/api/donors/:id/connect',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const requester = await requireActiveUser(req);
      const donorId = asString(req.params.id);
      const donor = await db.findDonorById(donorId);
      if (!donor) {
        throw new AppError('Donor not found.', 404);
      }

      const donorUser = await db.findUserById(donor.userId);
      if (!donorUser || !donorUser.isActive) {
        throw new AppError('This donor account is currently inactive.', 404);
      }

      const priv = donor.privacyPreferences || {
        allowDirectContact: true,
        showPhoneWithConsent: false,
        showLastDonationDate: true,
      };
      if (!priv.allowDirectContact) {
        throw new AppError(
          'This donor has disabled direct contact requests in their privacy settings. Please submit an Emergency Request instead.',
          403,
          'CONTACT_RESTRICTED'
        );
      }

      const body = req.body as Record<string, unknown>;
      const hospitalName = asString(body.hospitalName) || 'Nearby Hospital Blood Bank';
      const message =
        asString(body.message).slice(0, 240) ||
        `Urgent blood requirement at ${hospitalName}. Please respond if available.`;

      const inApp = createInAppNotification({
        userId: donor.userId,
        recipientLabel: donor.fullName,
        type: 'direct_connect',
        subject: `Direct Blood Request from ${requester.fullName} (${donor.bloodGroup})`,
        message: `${requester.fullName} (+91 ${requester.phone}) requested ${donor.bloodGroup} at ${hospitalName}. Note: ${message}`,
      });
      const emailAlert = donor.email
        ? await dispatchEmailNotification(
            donor.email,
            `Direct Blood Request from ${requester.fullName} (${donor.bloodGroup})`,
            `${requester.fullName} (+91 ${requester.phone}) is requesting ${donor.bloodGroup} blood at ${hospitalName} (${donor.location.city}). Note: ${message}`,
            donor.userId
          )
        : null;
      const smsAlert = donor.phone
        ? await dispatchIndianSmsNotification(
            donor.phone,
            `[BDFIND] ${requester.fullName} needs ${donor.bloodGroup} at ${hospitalName}. Call +91${requester.phone}.`,
            donor.userId
          )
        : null;

      await db.addNotifications(
        [inApp, emailAlert, smsAlert].filter((x): x is NotificationRecord => x !== null)
      );

      res.json({
        ok: true,
        donorPhone: donor.phone || '',
        donorName: donor.fullName,
        emailStatus: emailAlert?.status || 'Not Configured',
        smsStatus: smsAlert?.status || 'Not Configured',
        message: 'In-app alert delivered to donor.',
      });
    })
  );

  // Notification Center endpoints
  app.get(
    '/api/notifications',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const user = await requireActiveUser(req);
      const items = await db.listNotificationsForUser(user.id, user.email, user.phone);
      const unreadCount = items.filter((n) => !n.isRead).length;
      res.json({ notifications: items, unreadCount });
    })
  );

  app.patch(
    '/api/notifications/:id/read',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const user = await requireActiveUser(req);
      await db.markNotificationRead(asString(req.params.id), user.id);
      res.json({ ok: true });
    })
  );

  app.post(
    '/api/notifications/read-all',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const user = await requireActiveUser(req);
      await db.markAllNotificationsRead(user.id, user.email, user.phone);
      res.json({ ok: true });
    })
  );

  // Report inappropriate user, donor, or fake request
  app.post(
    '/api/reports',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const reporter = await requireActiveUser(req);
      const body = req.body as Record<string, unknown>;
      const targetTypeRaw = asString(body.targetType);
      const targetId = asString(body.targetId);
      const targetLabel = asString(body.targetLabel).slice(0, 140);
      const reason = asString(body.reason).slice(0, 400);

      if (
        (targetTypeRaw !== 'user' && targetTypeRaw !== 'donor' && targetTypeRaw !== 'request') ||
        !targetId ||
        reason.length < 5
      ) {
        throw new AppError('Please provide a valid target and reason (at least 5 characters).', 400);
      }

      const nowIso = new Date().toISOString();
      const report: AccountReport = {
        id: makeId('rep'),
        reporterUserId: reporter.id,
        reporterName: reporter.fullName,
        targetType: targetTypeRaw,
        targetId,
        targetLabel: targetLabel || `${targetTypeRaw}:${targetId}`,
        reason,
        status: 'Pending',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const created = await db.createReport(report);
      res.status(201).json({ report: created });
    })
  );

  // Personal Dashboard Summary
  app.get(
    '/api/dashboard',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const user = await requireActiveUser(req);
      const [donorProfile, allRequests, userResponses, notifications] = await Promise.all([
        db.findDonorByUserId(user.id),
        db.listRequests(),
        db.listResponsesByUserId(user.id),
        db.listNotificationsForUser(user.id, user.email, user.phone),
      ]);

      const myRequests = allRequests.filter(
        (r) =>
          r.requesterUserId === user.id ||
          r.contactEmail.toLowerCase() === user.email.toLowerCase()
      );

      const myPledges = userResponses
        .map((pledge) => {
          const request = allRequests.find((r) => r.id === pledge.requestId);
          return request ? { request, pledge } : null;
        })
        .filter((x): x is { request: BloodRequest; pledge: DonorResponseItem } => x !== null);

      const incomingRequests = donorProfile
        ? allRequests.filter((r) => {
            if (r.status === 'Closed' || r.status === 'Fulfilled' || r.status === 'Cancelled') {
              return false;
            }
            const compatible = COMPATIBLE_DONORS_FOR_RECIPIENT[r.bloodGroup];
            if (!compatible.includes(donorProfile.bloodGroup)) return false;
            const alreadyResponded = r.responses.some((resp) => resp.donorUserId === user.id);
            if (alreadyResponded) return false;
            return (
              r.location.state.toLowerCase() === donorProfile.location.state.toLowerCase() ||
              r.location.city.toLowerCase() === donorProfile.location.city.toLowerCase()
            );
          })
        : [];

      res.json({
        user,
        donorProfile,
        myRequests,
        myPledges,
        incomingRequests,
        notifications,
      });
    })
  );

  // ======================== ADMIN ROUTES (RBAC: Admin Only) ========================

  app.get(
    '/api/admin/overview',
    requireAuth,
    requireRole('admin'),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      await requireActiveUser(req);
      const [users, donors, requests, responses, reports, recentActivity] = await Promise.all([
        db.listUsers(),
        db.listDonors(),
        db.listRequests(),
        db.listAllResponses(),
        db.listReports(),
        db.listRecentNotifications(20),
      ]);

      const availableDonors = donors.filter((d) => d.isAvailable).length;
      const unavailableDonors = donors.length - availableDonors;
      const pendingRequests = requests.filter((r) => r.status === 'Open').length;
      const acceptedRequests = requests.filter((r) => r.status === 'Partially Fulfilled').length;
      const fulfilledRequests = requests.filter((r) => r.status === 'Fulfilled').length;
      const cancelledRequests = requests.filter(
        (r) => r.status === 'Cancelled' || r.status === 'Closed'
      ).length;
      const pendingReports = reports.filter((r) => r.status === 'Pending').length;

      const bloodGroupStats = BLOOD_GROUPS.map((bg) => ({
        bloodGroup: bg,
        donors: donors.filter((d) => d.bloodGroup === bg).length,
        availableDonors: donors.filter((d) => d.bloodGroup === bg && d.isAvailable).length,
        requests: requests.filter((r) => r.bloodGroup === bg).length,
      }));

      const stateMap = new Map<string, { state: string; donors: number; requests: number }>();
      for (const d of donors) {
        const entry = stateMap.get(d.location.state) || {
          state: d.location.state,
          donors: 0,
          requests: 0,
        };
        entry.donors += 1;
        stateMap.set(d.location.state, entry);
      }
      for (const r of requests) {
        const entry = stateMap.get(r.location.state) || {
          state: r.location.state,
          donors: 0,
          requests: 0,
        };
        entry.requests += 1;
        stateMap.set(r.location.state, entry);
      }

      const cityMap = new Map<
        string,
        { city: string; state: string; donors: number; requests: number }
      >();
      for (const d of donors) {
        const key = `${d.location.city}|${d.location.state}`;
        const entry = cityMap.get(key) || {
          city: d.location.city,
          state: d.location.state,
          donors: 0,
          requests: 0,
        };
        entry.donors += 1;
        cityMap.set(key, entry);
      }
      for (const r of requests) {
        const key = `${r.location.city}|${r.location.state}`;
        const entry = cityMap.get(key) || {
          city: r.location.city,
          state: r.location.state,
          donors: 0,
          requests: 0,
        };
        entry.requests += 1;
        cityMap.set(key, entry);
      }

      const urgencyStats: Record<UrgencyLevel, number> = {
        Critical: requests.filter((r) => r.urgency === 'Critical').length,
        Urgent: requests.filter((r) => r.urgency === 'Urgent').length,
        Standard: requests.filter((r) => r.urgency === 'Standard').length,
      };

      const payload: AdminDashboardData = {
        stats: {
          totalUsers: users.length,
          totalDonors: donors.length,
          availableDonors,
          unavailableDonors,
          totalRequests: requests.length,
          pendingRequests,
          acceptedRequests,
          fulfilledRequests,
          cancelledRequests,
          pendingReports,
        },
        bloodGroupStats,
        stateStats: Array.from(stateMap.values()).sort(
          (a, b) => b.donors + b.requests - (a.donors + a.requests)
        ),
        cityStats: Array.from(cityMap.values()).sort(
          (a, b) => b.donors + b.requests - (a.donors + a.requests)
        ),
        urgencyStats,
        recentUsers: users.slice(0, 6),
        recentRequests: requests.slice(0, 6),
        recentActivity,
        users,
        donors,
        requests,
        responses,
        reports,
      };

      res.json(payload);
    })
  );

  // Admin: edit user details, role, or deactivate/reactivate account
  app.patch(
    '/api/admin/users/:userId',
    requireAuth,
    requireRole('admin'),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const adminUser = await requireActiveUser(req);
      const targetUserId = asString(req.params.userId);
      const body = req.body as Record<string, unknown>;

      const updates: Parameters<typeof db.updateUserById>[1] = {};
      if (typeof body.fullName === 'string' && body.fullName.trim().length >= 2) {
        updates.fullName = body.fullName.trim().slice(0, 80);
      }
      if (typeof body.phone === 'string' && body.phone.trim()) {
        if (!isValidIndianMobile(body.phone)) {
          throw new AppError('Enter a valid 10-digit Indian mobile number (+91).', 400);
        }
        updates.phone = normalizeIndianMobile(body.phone);
      }
      if (typeof body.organization === 'string') {
        updates.organization = body.organization.trim().slice(0, 120);
      }
      if (typeof body.role === 'string') {
        const validRoles: UserRole[] = ['donor', 'requester', 'hospital', 'admin'];
        if (!validRoles.includes(body.role as UserRole)) {
          throw new AppError('Invalid user role.', 400);
        }
        updates.role = body.role as UserRole;
      }
      if (typeof body.isActive === 'boolean') {
        if (targetUserId === adminUser.id && body.isActive === false) {
          throw new AppError('Administrators cannot deactivate their own active session.', 400);
        }
        updates.isActive = body.isActive;
      }

      const updated = await db.updateUserById(targetUserId, updates);
      if (!updated) {
        throw new AppError('User not found.', 404);
      }
      res.json({ user: updated });
    })
  );

  // Admin: remove fake or inappropriate blood request
  app.delete(
    '/api/admin/requests/:id',
    requireAuth,
    requireRole('admin'),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      await requireActiveUser(req);
      const id = asString(req.params.id);
      const removed = await db.deleteRequestById(id);
      if (!removed) {
        throw new AppError('Blood request not found.', 404);
      }
      res.json({ ok: true, id });
    })
  );

  // Admin: review and update reported account/request
  app.patch(
    '/api/admin/reports/:id',
    requireAuth,
    requireRole('admin'),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      await requireActiveUser(req);
      const id = asString(req.params.id);
      const body = req.body as Record<string, unknown>;
      const status = asString(body.status) as AccountReport['status'];
      const adminNotes = asString(body.adminNotes).slice(0, 300);

      const allowed: AccountReport['status'][] = [
        'Pending',
        'Reviewed',
        'Action Taken',
        'Dismissed',
      ];
      if (!allowed.includes(status)) {
        throw new AppError('Invalid report status.', 400);
      }

      const updated = await db.updateReport(id, status, adminNotes);
      if (!updated) {
        throw new AppError('Report not found.', 404);
      }
      res.json({ report: updated });
    })
  );

  app.use(notFoundHandler);

  // Vite dev middleware or production static build
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.use(errorHandler);

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Blood Donor Finder – India] Running on http://localhost:${PORT} (IST)`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
