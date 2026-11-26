import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    phone: { type: String, required: true, match: /^[6-9][0-9]{9}$/ },
    countryCode: { type: String, default: '+91', required: true },
    role: { type: String, enum: ['donor', 'requester', 'hospital', 'admin'], default: 'donor' },
    isActive: { type: Boolean, default: true },
    organization: { type: String, default: '' },
  },
  { timestamps: true }
);

const DonationHistorySchema = new Schema(
  {
    id: { type: String, required: true },
    date: { type: String, required: true },
    hospitalName: { type: String, required: true },
    city: { type: String, required: true },
    units: { type: Number, default: 1 },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const PrivacyPreferencesSchema = new Schema(
  {
    allowDirectContact: { type: Boolean, default: true },
    showPhoneWithConsent: { type: Boolean, default: false },
    showLastDonationDate: { type: Boolean, default: true },
  },
  { _id: false }
);

const DonorSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, unique: true, index: true, ref: 'User' },
    fullName: { type: String, required: true },
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
      required: true,
      index: true,
    },
    phone: { type: String, required: true },
    countryCode: { type: String, default: '+91' },
    email: { type: String, required: true },
    age: { type: Number, required: true, min: 18, max: 65 },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other', 'Prefer not to say'],
      default: 'Prefer not to say',
    },
    weightKg: { type: Number, required: true, min: 45 },
    profilePicture: { type: String, default: '' },
    privacyPreferences: {
      type: PrivacyPreferencesSchema,
      default: () => ({
        allowDirectContact: true,
        showPhoneWithConsent: false,
        showLastDonationDate: true,
      }),
    },
    country: { type: String, default: 'India', required: true },
    state: { type: String, required: true, index: true },
    district: { type: String, required: true, index: true },
    city: { type: String, required: true, index: true },
    area: { type: String, required: true },
    pinCode: { type: String, required: true, match: /^[1-9][0-9]{5}$/, index: true },
    address: { type: String, default: '' },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    availability: { type: Boolean, default: true, index: true },
    lastDonationDate: { type: String, default: null },
    totalDonations: { type: Number, default: 0 },
    donationHistory: { type: [DonationHistorySchema], default: [] },
    verified: { type: Boolean, default: true },
    medicalNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

DonorSchema.index({ bloodGroup: 1, availability: 1, state: 1, city: 1 });

const BloodRequestSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    requesterId: { type: String, default: null, index: true, ref: 'User' },
    patientName: { type: String, required: true },
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
      required: true,
      index: true,
    },
    unitsRequired: { type: Number, required: true, min: 1, max: 20 },
    unitsFulfilled: { type: Number, default: 0 },
    hospitalName: { type: String, required: true },
    hospitalAddress: { type: String, default: '' },
    country: { type: String, default: 'India', required: true },
    state: { type: String, required: true, index: true },
    district: { type: String, required: true },
    city: { type: String, required: true, index: true },
    area: { type: String, required: true },
    pinCode: { type: String, required: true, match: /^[1-9][0-9]{5}$/, index: true },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    contactPerson: { type: String, required: true },
    contactPhone: { type: String, required: true },
    countryCode: { type: String, default: '+91', required: true },
    contactEmail: { type: String, required: true },
    requiredDate: { type: String, required: true },
    priority: { type: String, enum: ['Critical', 'Urgent', 'Standard'], default: 'Urgent' },
    additionalInformation: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Open', 'Partially Fulfilled', 'Fulfilled', 'Closed', 'Cancelled'],
      default: 'Open',
      index: true,
    },
  },
  { timestamps: true }
);

const DonorResponseSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    requestId: { type: String, required: true, index: true, ref: 'BloodRequest' },
    donorId: { type: String, required: true, index: true, ref: 'Donor' },
    donorUserId: { type: String, required: true, index: true, ref: 'User' },
    donorName: { type: String, required: true },
    donorPhone: { type: String, required: true },
    donorBloodGroup: { type: String, required: true },
    donorCity: { type: String, required: true },
    etaMinutes: { type: Number, default: 30 },
    responseStatus: {
      type: String,
      enum: ['Pledged', 'Confirmed', 'Completed', 'Declined'],
      default: 'Pledged',
    },
    responseDate: { type: String, required: true },
    message: { type: String, default: '' },
  },
  { timestamps: true }
);

DonorResponseSchema.index({ requestId: 1, donorUserId: 1 }, { unique: true });

const NotificationLogSchema = new Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, default: null, index: true },
  channel: { type: String, enum: ['email', 'sms', 'in_app'], required: true },
  type: { type: String, default: 'general' },
  recipient: { type: String, required: true },
  subject: { type: String, required: true },
  message: { type: String, required: true },
  relatedRequestId: { type: String, default: null },
  isRead: { type: Boolean, default: false, index: true },
  status: {
    type: String,
    enum: ['Delivered', 'Sent', 'Not Configured', 'Failed'],
    required: true,
  },
  provider: { type: String, required: true },
  createdAt: { type: String, required: true },
});

const AccountReportSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    reporterUserId: { type: String, required: true },
    reporterName: { type: String, required: true },
    targetType: { type: String, enum: ['user', 'donor', 'request'], required: true },
    targetId: { type: String, required: true },
    targetLabel: { type: String, required: true },
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: ['Pending', 'Reviewed', 'Action Taken', 'Dismissed'],
      default: 'Pending',
    },
    adminNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const DonorModel = mongoose.models.Donor || mongoose.model('Donor', DonorSchema);
export const BloodRequestModel =
  mongoose.models.BloodRequest || mongoose.model('BloodRequest', BloodRequestSchema);
export const DonorResponseModel =
  mongoose.models.DonorResponse || mongoose.model('DonorResponse', DonorResponseSchema);
export const NotificationLogModel =
  mongoose.models.NotificationLog || mongoose.model('NotificationLog', NotificationLogSchema);
export const AccountReportModel =
  mongoose.models.AccountReport || mongoose.model('AccountReport', AccountReportSchema);
