import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { buildSeedData, type DatabaseSnapshot, type StoredUser } from './data/seedData.ts';
import {
  AccountReportModel,
  BloodRequestModel,
  DonorModel,
  DonorResponseModel,
  NotificationLogModel,
  UserModel,
} from './models/mongooseSchemas.ts';
import type {
  AccountReport,
  BloodRequest,
  DonationHistoryEntry,
  DonorProfile,
  DonorResponseItem,
  NotificationRecord,
  RequestStatus,
  ResponseStatus,
  UserAccount,
  UserRole,
} from '../src/types/blood.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'blood-donor-db.json');

const DEFAULT_PRIVACY = {
  allowDirectContact: true,
  showPhoneWithConsent: false,
  showLastDonationDate: true,
};

function donorDocToProfile(doc: Record<string, unknown>): DonorProfile {
  const priv = (doc.privacyPreferences as DonorProfile['privacyPreferences']) || DEFAULT_PRIVACY;
  return {
    id: String(doc.id),
    userId: String(doc.userId),
    fullName: String(doc.fullName),
    bloodGroup: doc.bloodGroup as DonorProfile['bloodGroup'],
    phone: String(doc.phone),
    countryCode: '+91',
    email: String(doc.email),
    age: Number(doc.age),
    gender: (doc.gender as DonorProfile['gender']) || 'Prefer not to say',
    weightKg: Number(doc.weightKg),
    profilePicture: doc.profilePicture ? String(doc.profilePicture) : '',
    privacyPreferences: {
      allowDirectContact: priv.allowDirectContact ?? true,
      showPhoneWithConsent: priv.showPhoneWithConsent ?? false,
      showLastDonationDate: priv.showLastDonationDate ?? true,
    },
    location: {
      country: 'India',
      state: String(doc.state),
      district: String(doc.district),
      city: String(doc.city),
      area: String(doc.area),
      pincode: String(doc.pinCode),
      address: doc.address ? String(doc.address) : '',
      lat: typeof doc.latitude === 'number' ? doc.latitude : null,
      lng: typeof doc.longitude === 'number' ? doc.longitude : null,
    },
    isAvailable: Boolean(doc.availability),
    lastDonationDate: (doc.lastDonationDate as string | null) ?? null,
    totalDonations: Number(doc.totalDonations || 0),
    donationHistory: Array.isArray(doc.donationHistory)
      ? (doc.donationHistory as DonationHistoryEntry[])
      : [],
    verified: Boolean(doc.verified ?? true),
    medicalNotes: doc.medicalNotes ? String(doc.medicalNotes) : '',
    createdAt: String(doc.createdAt || new Date().toISOString()),
    updatedAt: String(doc.updatedAt || new Date().toISOString()),
  };
}

function profileToDonorDoc(p: DonorProfile) {
  return {
    id: p.id,
    userId: p.userId,
    fullName: p.fullName,
    bloodGroup: p.bloodGroup,
    phone: p.phone || '',
    countryCode: '+91',
    email: p.email || '',
    age: p.age,
    gender: p.gender || 'Prefer not to say',
    weightKg: p.weightKg,
    profilePicture: p.profilePicture || '',
    privacyPreferences: p.privacyPreferences || DEFAULT_PRIVACY,
    country: 'India',
    state: p.location.state,
    district: p.location.district,
    city: p.location.city,
    area: p.location.area,
    pinCode: p.location.pincode,
    address: p.location.address || '',
    latitude: p.location.lat,
    longitude: p.location.lng,
    availability: p.isAvailable,
    lastDonationDate: p.lastDonationDate,
    totalDonations: p.totalDonations,
    donationHistory: p.donationHistory,
    verified: p.verified,
    medicalNotes: p.medicalNotes || '',
  };
}

function requestDocToDto(
  doc: Record<string, unknown>,
  responses: DonorResponseItem[]
): BloodRequest {
  return {
    id: String(doc.id),
    requesterUserId: (doc.requesterId as string | null) ?? null,
    patientName: String(doc.patientName),
    contactName: String(doc.contactPerson),
    contactPhone: String(doc.contactPhone),
    countryCode: '+91',
    contactEmail: String(doc.contactEmail),
    bloodGroup: doc.bloodGroup as BloodRequest['bloodGroup'],
    unitsRequired: Number(doc.unitsRequired),
    unitsFulfilled: Number(doc.unitsFulfilled || 0),
    urgency: doc.priority as BloodRequest['urgency'],
    hospitalName: String(doc.hospitalName),
    hospitalAddress: doc.hospitalAddress ? String(doc.hospitalAddress) : '',
    location: {
      country: 'India',
      state: String(doc.state),
      district: String(doc.district),
      city: String(doc.city),
      area: String(doc.area),
      pincode: String(doc.pinCode),
      lat: typeof doc.latitude === 'number' ? doc.latitude : null,
      lng: typeof doc.longitude === 'number' ? doc.longitude : null,
    },
    requiredBy: String(doc.requiredDate),
    notes: doc.additionalInformation ? String(doc.additionalInformation) : '',
    status: doc.status as RequestStatus,
    responses,
    createdAt: String(doc.createdAt || new Date().toISOString()),
    updatedAt: String(doc.updatedAt || new Date().toISOString()),
  };
}

function dtoToRequestDoc(r: BloodRequest) {
  return {
    id: r.id,
    requesterId: r.requesterUserId,
    patientName: r.patientName,
    bloodGroup: r.bloodGroup,
    unitsRequired: r.unitsRequired,
    unitsFulfilled: r.unitsFulfilled,
    hospitalName: r.hospitalName,
    hospitalAddress: r.hospitalAddress,
    country: 'India',
    state: r.location.state,
    district: r.location.district,
    city: r.location.city,
    area: r.location.area,
    pinCode: r.location.pincode,
    latitude: r.location.lat,
    longitude: r.location.lng,
    contactPerson: r.contactName,
    contactPhone: r.contactPhone,
    countryCode: '+91',
    contactEmail: r.contactEmail,
    requiredDate: r.requiredBy,
    priority: r.urgency,
    additionalInformation: r.notes,
    status: r.status,
  };
}

function responseDocToDto(doc: Record<string, unknown>): DonorResponseItem {
  return {
    id: String(doc.id),
    requestId: String(doc.requestId),
    donorId: String(doc.donorId),
    donorUserId: String(doc.donorUserId),
    donorName: String(doc.donorName),
    donorPhone: String(doc.donorPhone),
    donorBloodGroup: doc.donorBloodGroup as DonorResponseItem['donorBloodGroup'],
    donorCity: String(doc.donorCity),
    etaMinutes: Number(doc.etaMinutes || 30),
    message: doc.message ? String(doc.message) : '',
    status: doc.responseStatus as DonorResponseItem['status'],
    responseDate: String(doc.responseDate),
    createdAt: String(doc.createdAt || doc.responseDate),
    updatedAt: String(doc.updatedAt || doc.responseDate),
  };
}

class DatabaseRepository {
  private useMongo = false;
  private snapshot: DatabaseSnapshot | null = null;
  private writeQueue: Promise<void> = Promise.resolve();

  async init(): Promise<void> {
    const mongoUri = process.env.MONGODB_URI?.trim();
    if (mongoUri) {
      try {
        await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
        this.useMongo = true;
        const userCount = await UserModel.countDocuments();
        if (userCount === 0) {
          const seed = buildSeedData();
          await UserModel.insertMany(seed.users);
          await DonorModel.insertMany(seed.donors.map(profileToDonorDoc));
          await BloodRequestModel.insertMany(seed.requests.map(dtoToRequestDoc));
          await DonorResponseModel.insertMany(
            seed.responses.map((r) => ({ ...r, responseStatus: r.status }))
          );
          await NotificationLogModel.insertMany(seed.notifications);
          await AccountReportModel.insertMany(seed.reports);
        }
        return;
      } catch (err) {
        console.warn(
          '[DB] MongoDB connection unavailable, using persistent local store:',
          (err as Error).message
        );
        this.useMongo = false;
      }
    }

    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<DatabaseSnapshot>;
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.donors)) {
          const seed = buildSeedData();
          const users = parsed.users.map((u) => ({
            ...u,
            countryCode: '+91' as const,
            isActive: u.isActive ?? true,
            updatedAt: u.updatedAt ?? u.createdAt,
          }));
          // Ensure seeded admin exists if upgrading from Part 1/2
          const seedAdmin = seed.users.find((u) => u.role === 'admin');
          if (seedAdmin && !users.some((u) => u.email === seedAdmin.email)) {
            users.unshift(seedAdmin);
          }

          const donors = parsed.donors.map((d) => ({
            ...d,
            countryCode: '+91' as const,
            privacyPreferences: d.privacyPreferences ?? { ...DEFAULT_PRIVACY },
            donationHistory: d.donationHistory ?? [],
            createdAt: d.createdAt ?? d.updatedAt,
          }));
          const requests = (parsed.requests || []).map((r) => ({
            ...r,
            countryCode: '+91' as const,
            hospitalAddress: r.hospitalAddress ?? `${r.location.area}, ${r.location.city}`,
          }));
          const responses =
            parsed.responses ||
            requests.flatMap((r) =>
              (r.responses || []).map((resp) => ({
                ...resp,
                donorId: resp.donorId || resp.donorUserId,
                responseDate: resp.responseDate || resp.createdAt,
                updatedAt: resp.updatedAt || resp.createdAt,
              }))
            );
          const notifications = (parsed.notifications || []).map((n) => ({
            ...n,
            isRead: n.isRead ?? false,
            status:
              (n.status as string) === 'Queued (Demo)'
                ? ('Not Configured' as const)
                : (n.status as NotificationRecord['status']),
          }));
          this.snapshot = {
            users,
            donors,
            requests,
            responses,
            notifications,
            reports: parsed.reports || seed.reports,
          };
          await this.persistSnapshot();
          return;
        }
      } catch {
        // Fall through to re-seed
      }
    }

    this.snapshot = buildSeedData();
    await this.persistSnapshot();
  }

  private async persistSnapshot(): Promise<void> {
    if (this.useMongo || !this.snapshot) return;
    const data = JSON.stringify(this.snapshot, null, 2);
    this.writeQueue = this.writeQueue.then(async () => {
      const tempFile = `${DB_FILE}.tmp`;
      await fs.promises.writeFile(tempFile, data, 'utf-8');
      await fs.promises.rename(tempFile, DB_FILE);
    });
    await this.writeQueue;
  }

  private sanitizeUser(user: StoredUser): UserAccount {
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      countryCode: '+91',
      role: user.role,
      isActive: user.isActive ?? true,
      organization: user.organization,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt ?? user.createdAt,
    };
  }

  async listUsers(): Promise<UserAccount[]> {
    if (this.useMongo) {
      const docs = await UserModel.find({}).sort({ createdAt: -1 }).lean<StoredUser[]>();
      return docs.map((u) => this.sanitizeUser(u));
    }
    return [...this.snapshot!.users]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((u) => this.sanitizeUser(u));
  }

  async findUserByEmail(email: string): Promise<StoredUser | null> {
    const cleanEmail = email.trim().toLowerCase();
    if (this.useMongo) {
      return UserModel.findOne({ email: cleanEmail }).lean<StoredUser | null>();
    }
    return this.snapshot!.users.find((u) => u.email.toLowerCase() === cleanEmail) || null;
  }

  async findUserById(id: string): Promise<UserAccount | null> {
    if (this.useMongo) {
      const doc = await UserModel.findOne({ id }).lean<StoredUser | null>();
      return doc ? this.sanitizeUser(doc) : null;
    }
    const found = this.snapshot!.users.find((u) => u.id === id);
    return found ? this.sanitizeUser(found) : null;
  }

  async findStoredUserById(id: string): Promise<StoredUser | null> {
    if (this.useMongo) {
      return UserModel.findOne({ id }).lean<StoredUser | null>();
    }
    return this.snapshot!.users.find((u) => u.id === id) || null;
  }

  async createUser(user: StoredUser): Promise<UserAccount> {
    if (this.useMongo) {
      await UserModel.create(user);
      return this.sanitizeUser(user);
    }
    this.snapshot!.users.push(user);
    await this.persistSnapshot();
    return this.sanitizeUser(user);
  }

  async updateUserById(
    userId: string,
    updates: Partial<{
      fullName: string;
      phone: string;
      role: UserRole;
      isActive: boolean;
      organization: string;
      passwordHash: string;
    }>
  ): Promise<UserAccount | null> {
    const updatedAt = new Date().toISOString();
    if (this.useMongo) {
      const doc = await UserModel.findOneAndUpdate(
        { id: userId },
        { $set: { ...updates, updatedAt } },
        { new: true }
      ).lean<StoredUser | null>();
      if (doc && (updates.fullName || updates.phone)) {
        const donorPatch: Record<string, unknown> = { updatedAt };
        if (updates.fullName) donorPatch.fullName = updates.fullName;
        if (updates.phone) donorPatch.phone = updates.phone;
        await DonorModel.updateOne({ userId }, { $set: donorPatch });
      }
      return doc ? this.sanitizeUser(doc) : null;
    }

    const found = this.snapshot!.users.find((u) => u.id === userId);
    if (!found) return null;
    if (updates.fullName !== undefined) found.fullName = updates.fullName;
    if (updates.phone !== undefined) found.phone = updates.phone;
    if (updates.role !== undefined) found.role = updates.role;
    if (updates.isActive !== undefined) found.isActive = updates.isActive;
    if (updates.organization !== undefined) found.organization = updates.organization;
    if (updates.passwordHash !== undefined) found.passwordHash = updates.passwordHash;
    found.updatedAt = updatedAt;

    const donor = this.snapshot!.donors.find((d) => d.userId === userId);
    if (donor) {
      if (updates.fullName !== undefined) donor.fullName = updates.fullName;
      if (updates.phone !== undefined) donor.phone = updates.phone;
      donor.updatedAt = updatedAt;
    }

    await this.persistSnapshot();
    return this.sanitizeUser(found);
  }

  async listDonors(): Promise<DonorProfile[]> {
    if (this.useMongo) {
      const docs = await DonorModel.find({}).lean<Record<string, unknown>[]>();
      return docs.map(donorDocToProfile);
    }
    return [...this.snapshot!.donors];
  }

  async findDonorById(id: string): Promise<DonorProfile | null> {
    if (this.useMongo) {
      const doc = await DonorModel.findOne({ id }).lean<Record<string, unknown> | null>();
      return doc ? donorDocToProfile(doc) : null;
    }
    return this.snapshot!.donors.find((d) => d.id === id) || null;
  }

  async findDonorByUserId(userId: string): Promise<DonorProfile | null> {
    if (this.useMongo) {
      const doc = await DonorModel.findOne({ userId }).lean<Record<string, unknown> | null>();
      return doc ? donorDocToProfile(doc) : null;
    }
    return this.snapshot!.donors.find((d) => d.userId === userId) || null;
  }

  async upsertDonorProfile(profile: DonorProfile): Promise<DonorProfile> {
    if (this.useMongo) {
      const mapped = profileToDonorDoc(profile);
      const updated = await DonorModel.findOneAndUpdate(
        { userId: profile.userId },
        { $set: mapped },
        { upsert: true, new: true }
      ).lean<Record<string, unknown>>();
      return donorDocToProfile(updated!);
    }
    const idx = this.snapshot!.donors.findIndex((d) => d.userId === profile.userId);
    if (idx >= 0) {
      this.snapshot!.donors[idx] = profile;
    } else {
      this.snapshot!.donors.unshift(profile);
    }
    await this.persistSnapshot();
    return profile;
  }

  async addDonationHistory(
    userId: string,
    entry: DonationHistoryEntry
  ): Promise<DonorProfile | null> {
    const donor = await this.findDonorByUserId(userId);
    if (!donor) return null;

    const updatedHistory = [entry, ...(donor.donationHistory || [])];
    const updated: DonorProfile = {
      ...donor,
      lastDonationDate: entry.date,
      totalDonations: (donor.totalDonations || 0) + 1,
      donationHistory: updatedHistory,
      updatedAt: new Date().toISOString(),
    };
    return this.upsertDonorProfile(updated);
  }

  async listRequests(): Promise<BloodRequest[]> {
    if (this.useMongo) {
      const [docs, responseDocs] = await Promise.all([
        BloodRequestModel.find({}).sort({ createdAt: -1 }).lean<Record<string, unknown>[]>(),
        DonorResponseModel.find({}).sort({ createdAt: -1 }).lean<Record<string, unknown>[]>(),
      ]);
      const responsesByReq = new Map<string, DonorResponseItem[]>();
      for (const r of responseDocs) {
        const dto = responseDocToDto(r);
        const list = responsesByReq.get(dto.requestId) || [];
        list.push(dto);
        responsesByReq.set(dto.requestId, list);
      }
      return docs.map((d) => requestDocToDto(d, responsesByReq.get(String(d.id)) || []));
    }

    return [...this.snapshot!.requests]
      .map((reqItem) => ({
        ...reqItem,
        responses: this.snapshot!.responses.filter((resp) => resp.requestId === reqItem.id),
      }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async findRequestById(id: string): Promise<BloodRequest | null> {
    if (this.useMongo) {
      const [doc, responseDocs] = await Promise.all([
        BloodRequestModel.findOne({ id }).lean<Record<string, unknown> | null>(),
        DonorResponseModel.find({ requestId: id }).lean<Record<string, unknown>[]>(),
      ]);
      if (!doc) return null;
      return requestDocToDto(doc, responseDocs.map(responseDocToDto));
    }
    const found = this.snapshot!.requests.find((r) => r.id === id);
    if (!found) return null;
    return {
      ...found,
      responses: this.snapshot!.responses.filter((resp) => resp.requestId === id),
    };
  }

  async createRequest(reqItem: BloodRequest): Promise<BloodRequest> {
    if (this.useMongo) {
      await BloodRequestModel.create(dtoToRequestDoc(reqItem));
      return reqItem;
    }
    this.snapshot!.requests.unshift(reqItem);
    await this.persistSnapshot();
    return reqItem;
  }

  async updateRequestStatus(id: string, status: RequestStatus): Promise<BloodRequest | null> {
    const updatedAt = new Date().toISOString();
    if (this.useMongo) {
      await BloodRequestModel.updateOne({ id }, { $set: { status, updatedAt } });
      return this.findRequestById(id);
    }
    const found = this.snapshot!.requests.find((r) => r.id === id);
    if (!found) return null;
    found.status = status;
    found.updatedAt = updatedAt;
    await this.persistSnapshot();
    return this.findRequestById(id);
  }

  async deleteRequestById(id: string): Promise<boolean> {
    if (this.useMongo) {
      const result = await BloodRequestModel.deleteOne({ id });
      await DonorResponseModel.deleteMany({ requestId: id });
      return result.deletedCount > 0;
    }
    const idx = this.snapshot!.requests.findIndex((r) => r.id === id);
    if (idx < 0) return false;
    this.snapshot!.requests.splice(idx, 1);
    this.snapshot!.responses = this.snapshot!.responses.filter((r) => r.requestId !== id);
    await this.persistSnapshot();
    return true;
  }

  async addDonorResponse(
    requestId: string,
    responseItem: DonorResponseItem
  ): Promise<BloodRequest | null> {
    const updatedAt = new Date().toISOString();
    if (this.useMongo) {
      const reqDoc = await BloodRequestModel.findOne({ id: requestId });
      if (!reqDoc) return null;
      await DonorResponseModel.create({
        ...responseItem,
        responseStatus: responseItem.status,
      });
      reqDoc.unitsFulfilled = Math.min(reqDoc.unitsRequired, reqDoc.unitsFulfilled + 1);
      if (reqDoc.unitsFulfilled >= reqDoc.unitsRequired) {
        reqDoc.status = 'Fulfilled';
      } else if (reqDoc.unitsFulfilled > 0 && reqDoc.status === 'Open') {
        reqDoc.status = 'Partially Fulfilled';
      }
      reqDoc.updatedAt = updatedAt;
      await reqDoc.save();
      return this.findRequestById(requestId);
    }

    const found = this.snapshot!.requests.find((r) => r.id === requestId);
    if (!found) return null;
    this.snapshot!.responses.unshift(responseItem);
    found.unitsFulfilled = Math.min(found.unitsRequired, found.unitsFulfilled + 1);
    if (found.unitsFulfilled >= found.unitsRequired) {
      found.status = 'Fulfilled';
    } else if (found.unitsFulfilled > 0 && found.status === 'Open') {
      found.status = 'Partially Fulfilled';
    }
    found.updatedAt = updatedAt;
    await this.persistSnapshot();
    return this.findRequestById(requestId);
  }

  async listAllResponses(): Promise<DonorResponseItem[]> {
    if (this.useMongo) {
      const docs = await DonorResponseModel.find({})
        .sort({ createdAt: -1 })
        .lean<Record<string, unknown>[]>();
      return docs.map(responseDocToDto);
    }
    return [...this.snapshot!.responses].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async updateResponseStatus(
    responseId: string,
    status: ResponseStatus
  ): Promise<DonorResponseItem | null> {
    const updatedAt = new Date().toISOString();
    if (this.useMongo) {
      const doc = await DonorResponseModel.findOneAndUpdate(
        { id: responseId },
        { $set: { responseStatus: status, updatedAt } },
        { new: true }
      ).lean<Record<string, unknown> | null>();
      return doc ? responseDocToDto(doc) : null;
    }
    const found = this.snapshot!.responses.find((r) => r.id === responseId);
    if (!found) return null;
    found.status = status;
    found.updatedAt = updatedAt;
    await this.persistSnapshot();
    return found;
  }

  async listResponsesByUserId(donorUserId: string): Promise<DonorResponseItem[]> {
    if (this.useMongo) {
      const docs = await DonorResponseModel.find({ donorUserId })
        .sort({ createdAt: -1 })
        .lean<Record<string, unknown>[]>();
      return docs.map(responseDocToDto);
    }
    return this.snapshot!.responses.filter((r) => r.donorUserId === donorUserId);
  }

  async addNotifications(items: NotificationRecord[]): Promise<void> {
    if (items.length === 0) return;
    if (this.useMongo) {
      await NotificationLogModel.insertMany(items);
      return;
    }
    this.snapshot!.notifications.unshift(...items);
    this.snapshot!.notifications = this.snapshot!.notifications.slice(0, 250);
    await this.persistSnapshot();
  }

  async listNotificationsForUser(
    userId: string,
    recipientEmail?: string,
    recipientPhone?: string
  ): Promise<NotificationRecord[]> {
    let all: NotificationRecord[];
    if (this.useMongo) {
      all = await NotificationLogModel.find({})
        .sort({ createdAt: -1 })
        .limit(100)
        .lean<NotificationRecord[]>();
    } else {
      all = [...this.snapshot!.notifications];
    }
    return all.filter((n) => {
      if (n.userId && n.userId === userId) return true;
      if (recipientEmail && n.recipient.toLowerCase() === recipientEmail.toLowerCase()) return true;
      if (
        recipientPhone &&
        n.recipient.replace(/\D/g, '').endsWith(recipientPhone.replace(/\D/g, ''))
      ) {
        return true;
      }
      return false;
    });
  }

  async listRecentNotifications(limit = 20): Promise<NotificationRecord[]> {
    if (this.useMongo) {
      return NotificationLogModel.find({})
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean<NotificationRecord[]>();
    }
    return this.snapshot!.notifications.slice(0, limit);
  }

  async markNotificationRead(id: string, userId: string): Promise<boolean> {
    if (this.useMongo) {
      const res = await NotificationLogModel.updateOne(
        { id, userId },
        { $set: { isRead: true } }
      );
      return res.modifiedCount > 0;
    }
    const found = this.snapshot!.notifications.find((n) => n.id === id);
    if (!found) return false;
    if (found.userId && found.userId !== userId) return false;
    found.isRead = true;
    await this.persistSnapshot();
    return true;
  }

  async markAllNotificationsRead(userId: string, email?: string, phone?: string): Promise<void> {
    if (this.useMongo) {
      await NotificationLogModel.updateMany({ userId }, { $set: { isRead: true } });
      return;
    }
    for (const n of this.snapshot!.notifications) {
      if (
        n.userId === userId ||
        (email && n.recipient.toLowerCase() === email.toLowerCase()) ||
        (phone && n.recipient.replace(/\D/g, '').endsWith(phone.replace(/\D/g, '')))
      ) {
        n.isRead = true;
      }
    }
    await this.persistSnapshot();
  }

  async listReports(): Promise<AccountReport[]> {
    if (this.useMongo) {
      return AccountReportModel.find({}).sort({ createdAt: -1 }).lean<AccountReport[]>();
    }
    return [...this.snapshot!.reports].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async createReport(report: AccountReport): Promise<AccountReport> {
    if (this.useMongo) {
      await AccountReportModel.create(report);
      return report;
    }
    this.snapshot!.reports.unshift(report);
    await this.persistSnapshot();
    return report;
  }

  async updateReport(
    id: string,
    status: AccountReport['status'],
    adminNotes?: string
  ): Promise<AccountReport | null> {
    const updatedAt = new Date().toISOString();
    if (this.useMongo) {
      return AccountReportModel.findOneAndUpdate(
        { id },
        { $set: { status, adminNotes: adminNotes || '', updatedAt } },
        { new: true }
      ).lean<AccountReport | null>();
    }
    const found = this.snapshot!.reports.find((r) => r.id === id);
    if (!found) return null;
    found.status = status;
    if (adminNotes !== undefined) found.adminNotes = adminNotes;
    found.updatedAt = updatedAt;
    await this.persistSnapshot();
    return found;
  }

  getMode(): string {
    return this.useMongo ? 'MongoDB (Mongoose)' : 'Persistent Local Store (Mongoose-compatible)';
  }
}

export const db = new DatabaseRepository();
