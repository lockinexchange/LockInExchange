export type SchoolAppStatus =
  | 'submitted'
  | 'under_review'
  | 'info_required'
  | 'approved'
  | 'rejected'
  | 'onboarding'
  | 'active'
  | 'suspended';

export interface SchoolApplication {
  id: string;
  schoolName: string;
  schoolType: string;
  city: string;
  countryCode: string;
  website?: string;
  officialEmailPrivate: string;
  principalName: string;
  coordinatorName: string;
  estimatedStudents: number;
  proposedActivities: string;
  safeguardingConsent: boolean;
  status: SchoolAppStatus;
  createdAt: string;
  updatedAt: string;
}
