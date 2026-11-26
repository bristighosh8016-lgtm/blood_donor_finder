export const BLOOD_GROUPS = [
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-',
] as const;

export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export type UserRole = 'donor' | 'requester' | 'hospital' | 'admin';

export type UrgencyLevel = 'Critical' | 'Urgent' | 'Standard';

export type RequestStatus =
  | 'Open'
  | 'Partially Fulfilled'
  | 'Fulfilled'
  | 'Closed'
  | 'Cancelled';

export type DonorGender = 'Male' | 'Female' | 'Other' | 'Prefer not to say';

export type ResponseStatus = 'Pledged' | 'Confirmed' | 'Completed' | 'Declined';

export interface IndianLocation {
  country: 'India';
  state: string;
  district: string;
  city: string;
  area: string;
  pincode: string;
  address?: string;
  lat: number | null;
  lng: number | null;
}

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  phone: string; // 10-digit Indian mobile
  countryCode: '+91';
  role: UserRole;
  isActive: boolean;
  organization?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DonationHistoryEntry {
  id: string;
  date: string;
  hospitalName: string;
  city: string;
  units: number;
  notes?: string;
}

export interface DonorPrivacyPreferences {
  allowDirectContact: boolean;
  showPhoneWithConsent: boolean;
  showLastDonationDate: boolean;
}

export interface DonorProfile {
  id: string;
  userId: string;
  fullName: string;
  bloodGroup: BloodGroup;
  phone?: string; // Redacted on public search; exposed only to owner, admin, or consented connect
  maskedPhone?: string;
  countryCode: '+91';
  email?: string;
  age: number;
  gender?: DonorGender;
  weightKg: number;
  profilePicture?: string;
  privacyPreferences: DonorPrivacyPreferences;
  location: IndianLocation;
  isAvailable: boolean;
  lastDonationDate: string | null;
  totalDonations: number;
  donationHistory: DonationHistoryEntry[];
  verified: boolean;
  medicalNotes?: string;
  createdAt: string;
  updatedAt: string;
  distanceKm?: number | null;
}

export interface DonorResponseItem {
  id: string;
  requestId: string;
  donorId: string;
  donorUserId: string;
  donorName: string;
  donorPhone: string;
  donorBloodGroup: BloodGroup;
  donorCity: string;
  etaMinutes: number;
  message: string;
  status: ResponseStatus;
  responseDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface BloodRequest {
  id: string;
  requesterUserId: string | null;
  patientName: string;
  contactName: string;
  contactPhone: string;
  countryCode: '+91';
  contactEmail: string;
  bloodGroup: BloodGroup;
  unitsRequired: number;
  unitsFulfilled: number;
  urgency: UrgencyLevel;
  hospitalName: string;
  hospitalAddress: string;
  location: IndianLocation;
  requiredBy: string;
  notes: string;
  status: RequestStatus;
  responses: DonorResponseItem[];
  createdAt: string;
  updatedAt: string;
}

export interface NotificationRecord {
  id: string;
  userId?: string | null;
  channel: 'email' | 'sms' | 'in_app';
  type?: string;
  recipient: string;
  subject: string;
  message: string;
  relatedRequestId?: string | null;
  isRead: boolean;
  status: 'Delivered' | 'Sent' | 'Not Configured' | 'Failed';
  provider: string;
  createdAt: string;
}

export interface AccountReport {
  id: string;
  reporterUserId: string;
  reporterName: string;
  targetType: 'user' | 'donor' | 'request';
  targetId: string;
  targetLabel: string;
  reason: string;
  status: 'Pending' | 'Reviewed' | 'Action Taken' | 'Dismissed';
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformStats {
  totalDonors: number;
  availableDonors: number;
  openRequests: number;
  criticalRequests: number;
  citiesCovered: number;
  statesCovered: number;
  bloodGroupCounts: Record<BloodGroup, number>;
}

export interface AdminDashboardData {
  stats: {
    totalUsers: number;
    totalDonors: number;
    availableDonors: number;
    unavailableDonors: number;
    totalRequests: number;
    pendingRequests: number;
    acceptedRequests: number;
    fulfilledRequests: number;
    cancelledRequests: number;
    pendingReports: number;
  };
  bloodGroupStats: Array<{
    bloodGroup: BloodGroup;
    donors: number;
    availableDonors: number;
    requests: number;
  }>;
  stateStats: Array<{ state: string; donors: number; requests: number }>;
  cityStats: Array<{ city: string; state: string; donors: number; requests: number }>;
  urgencyStats: Record<UrgencyLevel, number>;
  recentUsers: UserAccount[];
  recentRequests: BloodRequest[];
  recentActivity: NotificationRecord[];
  users: UserAccount[];
  donors: DonorProfile[];
  requests: BloodRequest[];
  responses: DonorResponseItem[];
  reports: AccountReport[];
}

export const COMPATIBLE_DONORS_FOR_RECIPIENT: Record<BloodGroup, BloodGroup[]> = {
  'O-': ['O-'],
  'O+': ['O-', 'O+'],
  'A-': ['O-', 'A-'],
  'A+': ['O-', 'O+', 'A-', 'A+'],
  'B-': ['O-', 'B-'],
  'B+': ['O-', 'O+', 'B-', 'B+'],
  'AB-': ['O-', 'A-', 'B-', 'AB-'],
  'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
};

export const RECIPIENTS_FOR_DONOR: Record<BloodGroup, BloodGroup[]> = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A+', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B+', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+'],
};

export const BLOOD_GROUP_NOTES: Record<BloodGroup, string> = {
  'O-': 'Universal red cell donor for emergency trauma care',
  'O+': 'Most common Indian blood group; high hospital demand',
  'A+': 'Second most needed group across surgical wards',
  'A-': 'Rare negative type critical for A- and AB- patients',
  'B+': 'Widely prevalent across India; steady transfusion need',
  'B-': 'Scarce negative group vital for maternal & ICU care',
  'AB+': 'Universal red cell recipient; plasma donor priority',
  'AB-': 'Rarest ABO/Rh group in India; high value for AB- care',
};
