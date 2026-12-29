export type TrailStatus = 'Open' | 'Caution' | 'Closed';
export type TrailDifficulty = 'Beginner' | 'Moderate' | 'Challenging' | 'Expert';
export type GuideAvailability = 'Available' | 'On Climb' | 'Unavailable';
export type VerificationStatus = 'Pending' | 'Verified' | 'Suspended';
export type PermitStatus = 'Pending' | 'Confirmed' | 'Active' | 'Completed' | 'Cancelled';
export type ActiveWorkspace = 'trails' | 'permits' | 'guide' | 'admin';

export interface Trail {
  id: string;
  name: string;
  peak: string;
  municipality: string;
  difficulty: TrailDifficulty;
  elevationMeters: number;
  distanceKm: number;
  estimatedDays: number;
  status: TrailStatus;
  advisory: string;
  dailyCap: number;
  bookedToday: number;
  maxHikersPerGuide: number;
  environmentalFee: number;
  lguPermitFee: number;
  denrFee: number;
  imageUrl?: string;
  updatedAt: string;
}

export interface Guide {
  id: string;
  ownerId: string;
  fullName: string;
  accreditationCode: string;
  municipality: string;
  dailyRate: number;
  maxGroupSize: number;
  availability: GuideAvailability;
  verificationStatus: VerificationStatus;
  expiryDate: string;
  completedClimbs: number;
  languages: string[];
  avatarUrl?: string;
  updatedAt: string;
}

export interface Permit {
  id: string;
  permitCode: string;
  trailId: string;
  trailName: string;
  hikerUid: string;
  leadHikerName: string;
  emergencyContact: string;
  guideId: string;
  guideUid: string;
  guideName: string;
  climbDate: string;
  hikerCount: number;
  guidesRequired: number;
  environmentalSubtotal: number;
  lguSubtotal: number;
  denrSubtotal: number;
  guideSubtotal: number;
  totalFee: number;
  status: PermitStatus;
  checkInAt?: string;
  checkOutAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FeeBreakdown {
  hikerCount: number;
  estimatedDays: number;
  guidesRequired: number;
  environmentalSubtotal: number;
  lguSubtotal: number;
  denrSubtotal: number;
  guideSubtotal: number;
  totalFee: number;
}
