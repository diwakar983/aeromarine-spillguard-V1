/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RoleType, AuthOfficer, AuthSession } from '../types';
import { getApiUrl } from './apiConfig';

const TOKEN_STORAGE_KEY = 'spillguard_jwt_token';
const USER_STORAGE_KEY = 'spillguard_auth_user';

// Default initial demo officer (Supervisor)
export const DEFAULT_OFFICER: AuthOfficer = {
  id: 2,
  email: 'supervisor@spillguard.ntro.gov.in',
  name: 'Capt. Rajeshwar Varma',
  role: 'Supervisor',
  agency: 'NTRO Maritime Surveillance Division',
  clearance_level: 'SECRET // NOFORN',
  permissions: [
    'investigation:read',
    'investigation:analyze',
    'sar:read',
    'ais:read',
    'metocean:read',
    'spatial:read',
    'spills:read',
    'spills:create',
    'spills:update',
    'reports:read',
    'reports:create',
    'reports:update',
    'reports:approve',
    'alerts:read',
    'alerts:create',
    'alerts:update',
    'alerts:assign',
    'users:read',
  ],
  is_active: true,
};

export const DEMO_ROLES_INFO: Record<RoleType, {
  name: string;
  email: string;
  agency: string;
  clearance: string;
  color: string;
  badgeBg: string;
  badgeBorder: string;
  description: string;
  allowedActions: string[];
  restrictedActions: string[];
}> = {
  'Analyst': {
    name: 'Dr. Arvind Swaminathan',
    email: 'analyst@spillguard.ntro.gov.in',
    agency: 'INCOIS Ocean Metocean Forensics Lab',
    clearance: 'RESTRICTED // PS-26143',
    color: 'text-cyan-400',
    badgeBg: 'bg-cyan-950/60',
    badgeBorder: 'border-cyan-500/40',
    description: 'Specializes in SAR backscatter analysis, hindcast drift simulations, spatio-temporal vessel correlation, and drafting forensic case dossiers.',
    allowedActions: [
      'View Real-time AIS & Satellite SAR',
      'Execute AI Forensics Attribution Analysis',
      'Run Hydrodynamic Hindcast/Forecast Models',
      'Create Draft Investigation Dossiers',
      'Issue Automated Pollution Alerts',
    ],
    restrictedActions: [
      'Cannot approve or finalize legal dossiers',
      'Cannot dispatch Coast Guard patrol vessels',
      'Cannot decommission or delete spill records',
    ],
  },
  'Supervisor': {
    name: 'Capt. Rajeshwar Varma',
    email: 'supervisor@spillguard.ntro.gov.in',
    agency: 'NTRO Maritime Surveillance Division',
    clearance: 'SECRET // NOFORN',
    color: 'text-amber-400',
    badgeBg: 'bg-amber-950/60',
    badgeBorder: 'border-amber-500/40',
    description: 'Senior intelligence authority: validates forensic attribution dossiers, authorizes MARPOL legal submissions, and coordinates inter-agency response.',
    allowedActions: [
      'All Analyst capabilities',
      'Authorize & Finalize Forensic Reports',
      'Approve MARPOL Convention Legal Submissions',
      'Assign Critical Alerts to Response Units',
      'Update Incident & Oil Spill Status',
    ],
    restrictedActions: [
      'Cannot delete system logs or drop database tables',
    ],
  },
  'Coast Guard': {
    name: 'Cmdr. Sunita Deshmukh',
    email: 'coastguard@icg.gov.in',
    agency: 'Indian Coast Guard - PRV Samudra Prahari',
    clearance: 'CONFIDENTIAL // LAW-ENF',
    color: 'text-emerald-400',
    badgeBg: 'bg-emerald-950/60',
    badgeBorder: 'border-emerald-500/40',
    description: 'Enforcement & Operational Command: dispatches pollution response vessels (PRVs), orders aerial reconnaissance, and coordinates maritime interception.',
    allowedActions: [
      'View Real-time AIS & Satellite Surveillance',
      'Dispatch Pollution Response Vessels (PRVs)',
      'Order Coastal Radar / Aerial Interception',
      'Deploy Oil Containment Booms & Skimmers',
      'Update Vessel Risk & Enforcement Flags',
      'Acknowledge & Resolve Tactical Alerts',
    ],
    restrictedActions: [
      'Cannot modify SAR satellite telemetry algorithms',
      'Cannot delete finalized surveillance records',
    ],
  },
  'Administrator': {
    name: 'Director K. S. Nair',
    email: 'admin@spillguard.ntro.gov.in',
    agency: 'NTRO Cyber & Geospatial Directorate',
    clearance: 'TOP SECRET // SI/TK',
    color: 'text-rose-400',
    badgeBg: 'bg-rose-950/60',
    badgeBorder: 'border-rose-500/40',
    description: 'Full uninhibited administrative clearance: manages surveillance officer credentials, database maintenance, API security policies, and system audits.',
    allowedActions: [
      'Unrestricted Access to All System Modules',
      'Manage Officer Accounts & Clearance Levels',
      'Execute Database Reseed & Schema Operations',
      'Purge/Delete Spill and Vessel Records',
      'Audit Full System Access Logs',
    ],
    restrictedActions: [],
  },
};

class AuthService {
  private currentOfficer: AuthOfficer = DEFAULT_OFFICER;
  private token: string | null = null;
  private listeners: Array<(officer: AuthOfficer) => void> = [];

  constructor() {
    this.initFromStorage();
  }

  private initFromStorage() {
    try {
      const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      const savedUser = localStorage.getItem(USER_STORAGE_KEY);
      if (savedToken && savedUser) {
        this.token = savedToken;
        this.currentOfficer = JSON.parse(savedUser);
      } else {
        // Automatically fetch initial token from backend
        this.switchRole('Supervisor').catch(() => {
          this.currentOfficer = DEFAULT_OFFICER;
        });
      }
    } catch {
      this.currentOfficer = DEFAULT_OFFICER;
    }
  }

  public getOfficer(): AuthOfficer {
    return this.currentOfficer;
  }

  public getToken(): string | null {
    return this.token;
  }

  public getAuthHeaders(): HeadersInit {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    return headers;
  }

  public getAuthHeadersForUpload(): HeadersInit {
    const headers: Record<string, string> = {};
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    return headers;
  }

  public subscribe(callback: (officer: AuthOfficer) => void): () => void {
    this.listeners.push(callback);
    callback(this.currentOfficer);
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  private notify() {
    this.listeners.forEach(cb => cb(this.currentOfficer));
  }

  public async switchRole(role: RoleType): Promise<AuthSession> {
    try {
      const response = await fetch(getApiUrl('/api/auth/switch-role'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });

      if (!response.ok) {
        throw new Error(`Failed to switch role to ${role}`);
      }

      const data = await response.json();
      this.token = data.access_token;
      this.currentOfficer = data.user;

      localStorage.setItem(TOKEN_STORAGE_KEY, this.token || '');
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(this.currentOfficer));

      this.notify();
      return {
        accessToken: data.access_token,
        tokenType: data.token_type,
        expiresIn: data.expires_in,
        user: data.user,
      };
    } catch (err) {
      console.warn('[AuthService] Switch role fallback in local state:', err);
      // Fallback local update
      const info = DEMO_ROLES_INFO[role];
      const fallbackOfficer: AuthOfficer = {
        id: role === 'Analyst' ? 1 : role === 'Supervisor' ? 2 : role === 'Coast Guard' ? 3 : 4,
        email: info.email,
        name: info.name,
        role: role,
        agency: info.agency,
        clearance_level: info.clearance,
        permissions: ['*'],
        is_active: true,
      };
      this.currentOfficer = fallbackOfficer;
      this.notify();
      return {
        accessToken: 'demo-jwt-fallback-token',
        tokenType: 'bearer',
        expiresIn: 86400,
        user: fallbackOfficer,
      };
    }
  }

  public async login(email: string, password?: string): Promise<AuthSession> {
    const response = await fetch(getApiUrl('/api/auth/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ detail: 'Authentication failed' }));
      throw new Error(errorData.detail || 'Login failed');
    }

    const data = await response.json();
    this.token = data.access_token;
    this.currentOfficer = data.user;

    localStorage.setItem(TOKEN_STORAGE_KEY, this.token || '');
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(this.currentOfficer));

    this.notify();
    return {
      accessToken: data.access_token,
      tokenType: data.token_type,
      expiresIn: data.expires_in,
      user: data.user,
    };
  }

  public logout() {
    this.token = null;
    this.currentOfficer = DEFAULT_OFFICER;
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    this.notify();
  }

  public hasPermission(permission: string): boolean {
    if (this.currentOfficer.role === 'Administrator') return true;
    if (this.currentOfficer.permissions.includes('*')) return true;
    return this.currentOfficer.permissions.includes(permission);
  }

  public isRole(role: RoleType | RoleType[]): boolean {
    if (this.currentOfficer.role === 'Administrator') return true;
    if (Array.isArray(role)) {
      return role.includes(this.currentOfficer.role);
    }
    return this.currentOfficer.role === role;
  }
}

export const authService = new AuthService();
