import { SetMetadata } from '@nestjs/common';

export const PUBLIC_ROUTE = 'pulih:public';
export const OPTIONAL_AUTH = 'pulih:optional-auth';
export const ALLOW_UNINITIALIZED = 'pulih:allow-uninitialized';
export const REQUIRED_ROLES = 'pulih:roles';
export const ALLOW_CONSENT_SETUP = 'pulih:allow-consent-setup';

export const Public = () => SetMetadata(PUBLIC_ROUTE, true);
export const OptionalAuth = () => SetMetadata(OPTIONAL_AUTH, true);
export const AllowUninitialized = () => SetMetadata(ALLOW_UNINITIALIZED, true);
export const Roles = (...roles: string[]) => SetMetadata(REQUIRED_ROLES, roles);
export const AllowConsentSetup = () => SetMetadata(ALLOW_CONSENT_SETUP, true);
export const REPORT_PROFILE_SETUP_REQUIRED = 'reportProfileSetupRequired';
export const ReportProfileSetupRequired = () => SetMetadata(REPORT_PROFILE_SETUP_REQUIRED, true);
