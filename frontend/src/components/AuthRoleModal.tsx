/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Shield,
  KeyRound,
  UserCheck,
  Lock,
  Unlock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  X,
  RefreshCw,
  Award,
  Radio,
  FileCheck,
  Ship,
  Terminal,
  ChevronRight,
  Fingerprint,
} from 'lucide-react';
import { authService, DEMO_ROLES_INFO } from '../services/authService';
import { RoleType, AuthOfficer } from '../types';

interface AuthRoleModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthRoleModal: React.FC<AuthRoleModalProps> = ({ isOpen, onClose }) => {
  const [officer, setOfficer] = useState<AuthOfficer>(authService.getOfficer());
  const [isSwitching, setIsSwitching] = useState(false);
  const [activeTab, setActiveTab] = useState<'switch' | 'matrix' | 'token'>('switch');
  const [customEmail, setCustomEmail] = useState('');
  const [customPassword, setCustomPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginSuccess, setLoginSuccess] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = authService.subscribe((updated) => {
      setOfficer(updated);
    });
    return unsubscribe;
  }, []);

  if (!isOpen) return null;

  const currentToken = authService.getToken();

  const handleRoleSelect = async (role: RoleType) => {
    setIsSwitching(true);
    setLoginError(null);
    try {
      await authService.switchRole(role);
      setLoginSuccess(`Signed in as ${role}: ${DEMO_ROLES_INFO[role].name}`);
      setTimeout(() => setLoginSuccess(null), 3500);
    } catch (err: any) {
      setLoginError(err.message || 'Failed to switch role');
    } finally {
      setIsSwitching(false);
    }
  };

  const handleCustomLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customEmail) return;
    setIsSwitching(true);
    setLoginError(null);
    try {
      await authService.login(customEmail, customPassword || undefined);
      setLoginSuccess(`Authenticated successfully as ${customEmail}`);
      setCustomPassword('');
      setTimeout(() => setLoginSuccess(null), 3500);
    } catch (err: any) {
      setLoginError(err.message || 'Login failed');
    } finally {
      setIsSwitching(false);
    }
  };

  const roles: RoleType[] = ['Analyst', 'Supervisor', 'Coast Guard', 'Administrator'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col text-slate-100 font-sans">
        
        {/* Header */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-6 py-4 bg-slate-900/95 border-b border-slate-800 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-cyan-600/20 to-blue-600/20 border border-cyan-500/40 text-cyan-400 shadow-inner">
              <KeyRound className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold tracking-wide text-white uppercase font-mono">
                  NTRO Surveillance RBAC & JWT Authentication
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase bg-emerald-950/80 text-emerald-400 border border-emerald-500/40 rounded-full font-mono">
                  HS256 Verified
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Multi-Role Security Policy & Investigation API Authorization
              </p>
            </div>
          </div>
          
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Active Officer Banner */}
        <div className="px-6 py-4 bg-slate-950/60 border-b border-slate-800/80">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-slate-900/90 border border-slate-700/60 shadow-inner">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-cyan-900 to-blue-800 border-2 border-cyan-400/60 flex items-center justify-center font-bold text-cyan-200 text-lg shadow-md font-mono">
                  {officer.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                </div>
                <div className="absolute -bottom-1 -right-1 p-0.5 rounded-full bg-emerald-500 text-slate-950">
                  <CheckCircle2 className="w-3.5 h-3.5 fill-emerald-400 text-slate-950" />
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white text-base tracking-wide">
                    {officer.name}
                  </span>
                  <span className={`px-2.5 py-0.5 text-xs font-bold font-mono rounded-md border ${DEMO_ROLES_INFO[officer.role]?.badgeBg || 'bg-slate-800'} ${DEMO_ROLES_INFO[officer.role]?.color || 'text-white'} ${DEMO_ROLES_INFO[officer.role]?.badgeBorder || 'border-slate-600'}`}>
                    {officer.role}
                  </span>
                </div>
                <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                  <span className="flex items-center gap-1 font-mono">
                    <Fingerprint className="w-3.5 h-3.5 text-cyan-400" />
                    {officer.email}
                  </span>
                  <span>•</span>
                  <span>{officer.agency}</span>
                </div>
              </div>
            </div>

            <div className="text-right">
              <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                Clearance Level
              </div>
              <div className="text-xs font-mono font-bold text-amber-400 px-2 py-0.5 rounded bg-amber-950/40 border border-amber-500/30 inline-block mt-0.5">
                {officer.clearance_level || 'RESTRICTED'}
              </div>
            </div>
          </div>

          {loginSuccess && (
            <div className="mt-3 p-3 text-xs text-emerald-300 bg-emerald-950/50 border border-emerald-500/40 rounded-lg flex items-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>{loginSuccess}</span>
            </div>
          )}

          {loginError && (
            <div className="mt-3 p-3 text-xs text-rose-300 bg-rose-950/50 border border-rose-500/40 rounded-lg flex items-center gap-2 animate-fadeIn">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{loginError}</span>
            </div>
          )}
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 px-6 bg-slate-900/50">
          <button
            onClick={() => setActiveTab('switch')}
            className={`flex items-center gap-2 py-3 px-4 text-xs font-semibold tracking-wider uppercase border-b-2 transition-colors ${
              activeTab === 'switch'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            Switch Operational Role (4 Roles)
          </button>
          <button
            onClick={() => setActiveTab('matrix')}
            className={`flex items-center gap-2 py-3 px-4 text-xs font-semibold tracking-wider uppercase border-b-2 transition-colors ${
              activeTab === 'matrix'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Shield className="w-4 h-4" />
            RBAC Permissions Matrix
          </button>
          <button
            onClick={() => setActiveTab('token')}
            className={`flex items-center gap-2 py-3 px-4 text-xs font-semibold tracking-wider uppercase border-b-2 transition-colors ${
              activeTab === 'token'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-4 h-4" />
            Live JWT Claims & Token Inspector
          </button>
        </div>

        {/* Tab Contents */}
        <div className="p-6">
          {activeTab === 'switch' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wide">
                    Select Target Operational Role
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Click any role profile to issue a signed JWT and test role-restricted investigation APIs.
                  </p>
                </div>
                {isSwitching && (
                  <div className="flex items-center gap-2 text-xs text-cyan-400 font-mono">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Signing JWT...
                  </div>
                )}
              </div>

              {/* 4 Role Selection Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {roles.map((roleKey) => {
                  const info = DEMO_ROLES_INFO[roleKey];
                  const isActive = officer.role === roleKey;

                  return (
                    <div
                      key={roleKey}
                      onClick={() => !isSwitching && handleRoleSelect(roleKey)}
                      className={`relative p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                        isActive
                          ? `${info.badgeBg} ${info.badgeBorder} shadow-lg ring-1 ring-cyan-500/50 scale-[1.01]`
                          : 'bg-slate-950/40 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className={`px-2.5 py-1 text-xs font-bold font-mono rounded-md border ${info.badgeBg} ${info.color} ${info.badgeBorder}`}>
                            {roleKey}
                          </span>
                          {isActive && (
                            <span className="flex items-center gap-1 text-[11px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/30">
                              <CheckCircle2 className="w-3 h-3" /> ACTIVE IDENTITY
                            </span>
                          )}
                        </div>

                        <div className="mt-3">
                          <h4 className="font-semibold text-white text-sm">
                            {info.name}
                          </h4>
                          <p className="text-xs text-slate-400 mt-0.5 font-mono">
                            {info.email}
                          </p>
                          <p className="text-[11px] text-slate-300 mt-2 line-clamp-2 leading-relaxed">
                            {info.description}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-800/80">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[10px] font-mono text-slate-400">
                            CLEARANCE: <strong className="text-amber-300">{info.clearance.split('//')[0]}</strong>
                          </span>
                          <button
                            type="button"
                            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 ${
                              isActive
                                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                                : 'bg-slate-800 text-slate-300 hover:bg-cyan-600 hover:text-white'
                            }`}
                          >
                            {isActive ? 'Current Session' : 'Assume Identity'}
                            {!isActive && <ChevronRight className="w-3 h-3" />}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Custom Credential Login */}
              <div className="mt-8 pt-6 border-t border-slate-800">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">
                  Or Authenticate With Officer Email & Credentials
                </h4>
                <form onSubmit={handleCustomLogin} className="flex flex-wrap gap-3 items-center">
                  <input
                    type="email"
                    value={customEmail}
                    onChange={(e) => setCustomEmail(e.target.value)}
                    placeholder="officer@spillguard.ntro.gov.in"
                    className="flex-1 min-w-[240px] px-3.5 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                  <input
                    type="password"
                    value={customPassword}
                    onChange={(e) => setCustomPassword(e.target.value)}
                    placeholder="Password (e.g. analyst123)"
                    className="w-48 px-3.5 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                  <button
                    type="submit"
                    disabled={isSwitching}
                    className="px-4 py-2 text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    Sign In With JWT
                  </button>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'matrix' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wide">
                  Investigation Capabilities & RBAC Matrix
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Granular permission control across investigation, forensic legal attribution, and field enforcement operations.
                </p>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/40">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/80 text-slate-400 font-mono">
                      <th className="py-3 px-4 font-semibold uppercase">Surveillance Capability / API Action</th>
                      <th className="py-3 px-3 font-semibold text-center text-cyan-400 uppercase">Analyst</th>
                      <th className="py-3 px-3 font-semibold text-center text-amber-400 uppercase">Supervisor</th>
                      <th className="py-3 px-3 font-semibold text-center text-emerald-400 uppercase">Coast Guard</th>
                      <th className="py-3 px-3 font-semibold text-center text-rose-400 uppercase">Administrator</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-sans text-slate-300">
                    <tr>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">Live AIS & Satellite SAR Inspection</div>
                        <div className="text-[11px] text-slate-400">Stream NMEA packets, track AIS gaps, inspect SAR VV/VH backscatter</div>
                      </td>
                      <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                      <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                      <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                      <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">AI Spatio-Temporal Forensics & Hindcast</div>
                        <div className="text-[11px] text-slate-400">Execute numerical drift back-propagation & vessel intersection attribution</div>
                      </td>
                      <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                      <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                      <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                      <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">Draft & Create Forensic Investigation Reports</div>
                        <div className="text-[11px] text-slate-400">Compile initial evidence, suspect vessel ranking, and Bonn code analysis</div>
                      </td>
                      <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                      <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                      <td className="py-3 px-3 text-center"><span className="text-slate-500 font-mono">Read Only</span></td>
                      <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">Authorize & Approve MARPOL Legal Dossiers</div>
                        <div className="text-[11px] text-slate-400">Validate evidence chain-of-custody for international tribunal submission</div>
                      </td>
                      <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                      <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                      <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                      <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">Dispatch Pollution Response Vessels (PRVs)</div>
                        <div className="text-[11px] text-slate-400">Order tactical interception, deploy skimmer booms, escort suspect vessels</div>
                      </td>
                      <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                      <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                      <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                      <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">Decommission Records & Database Admin</div>
                        <div className="text-[11px] text-slate-400">Manage surveillance accounts, delete incident records, reseed database</div>
                      </td>
                      <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                      <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                      <td className="py-3 px-3 text-center"><XCircle className="w-4 h-4 text-rose-500/60 mx-auto" /></td>
                      <td className="py-3 px-3 text-center"><CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'token' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wide">
                  Signed JSON Web Token (JWT) Details
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Decoded token header and claims automatically attached in Authorization headers.
                </p>
              </div>

              {currentToken ? (
                <div className="space-y-4 font-mono text-xs">
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="flex items-center justify-between text-slate-400 pb-2 border-b border-slate-800">
                      <span>ENCODED BEARER TOKEN</span>
                      <span className="text-[10px] text-cyan-400">RFC-7519 HS256</span>
                    </div>
                    <div className="mt-2 text-[11px] text-cyan-300 break-all leading-relaxed max-h-24 overflow-y-auto">
                      {currentToken}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-slate-400 pb-2 border-b border-slate-800 text-[11px]">
                        JWT HEADER
                      </div>
                      <pre className="mt-2 text-emerald-400 text-[11px] leading-relaxed">
{JSON.stringify({ alg: 'HS256', typ: 'JWT' }, null, 2)}
                      </pre>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-slate-400 pb-2 border-b border-slate-800 text-[11px]">
                        PAYLOAD CLAIMS
                      </div>
                      <pre className="mt-2 text-amber-300 text-[11px] leading-relaxed max-h-48 overflow-y-auto">
{JSON.stringify(
  {
    sub: String(officer.id),
    email: officer.email,
    name: officer.name,
    role: officer.role,
    agency: officer.agency,
    clearance: officer.clearance_level,
    permissions: officer.permissions,
  },
  null,
  2
)}
                      </pre>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-slate-500 font-mono text-xs">
                  No active JWT token found. Select a role above to issue a signed token.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 z-20 flex items-center justify-between px-6 py-3.5 bg-slate-900/95 border-t border-slate-800 text-xs text-slate-400 backdrop-blur-md">
          <div className="flex items-center gap-2 font-mono text-[11px]">
            <Lock className="w-3.5 h-3.5 text-cyan-400" />
            <span>All Investigation APIs Secured with Bearer Token Injection</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 font-semibold text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
