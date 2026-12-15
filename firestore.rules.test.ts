// Security rules verification cases matching security_spec.md ("Dirty Dozen").
// Intended to be executed with @firebase/rules-unit-testing against a local Firestore emulator.

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payloadSummary: Record<string, unknown>;
}

export const DIRTY_DOZEN_SECURITY_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read/create on surat_masuk',
    collection: 'surat_masuk/sm-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { auth: null, id: 'sm-1', noSurat: '001/GMIT/2026' },
  },
  {
    id: 2,
    name: 'Unverified admin email spoof',
    collection: 'surat_masuk/sm-spoof-email',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { email: 'edwarddethan09@gmail.com', email_verified: false },
  },
  {
    id: 3,
    name: 'Identity spoofing via mismatched ownerUid',
    collection: 'surat_masuk/sm-uid-spoof',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { authUid: 'uid-attacker', ownerUid: 'uid-victim' },
  },
  {
    id: 4,
    name: 'Shadow field injection (isVerified: true)',
    collection: 'surat_keluar/sk-shadow',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { id: 'sk-shadow', isVerified: true },
  },
  {
    id: 5,
    name: 'Unscoped cross-tenant list query on surat_masuk',
    collection: 'surat_masuk',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { authUid: 'uid-non-admin', whereOwnerFilter: false },
  },
  {
    id: 6,
    name: 'PII access attempt on another owner staff_accounts doc',
    collection: 'staff_accounts/u1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { authUid: 'uid-non-admin', targetOwnerUid: 'uid-admin' },
  },
  {
    id: 7,
    name: 'Self-assigned ADMIN role on staff_accounts create',
    collection: 'staff_accounts/self-admin',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { authUid: 'uid-staff', role: 'ADMIN' },
  },
  {
    id: 8,
    name: 'Privilege escalation updating role to ADMIN',
    collection: 'staff_accounts/staff-1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { authUid: 'uid-staff', oldRole: 'STAF', newRole: 'ADMIN' },
  },
  {
    id: 9,
    name: 'ID poisoning with invalid path characters',
    collection: 'surat_masuk/bad$id..1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { docId: 'bad$id..1' },
  },
  {
    id: 10,
    name: 'Client-forged updatedAt timestamp not matching request.time',
    collection: 'surat_masuk/sm-time',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { updatedAt: '2025-01-01T00:00:00Z' },
  },
  {
    id: 11,
    name: 'Oversized string/array resource exhaustion',
    collection: 'surat_masuk/sm-oversize',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { perihalLength: 600, disposisiLength: 30 },
  },
  {
    id: 12,
    name: 'Mutating archived surat_keluar after terminal state DIARSIPKAN',
    collection: 'surat_keluar/sk-archived',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { existingStatus: 'DIARSIPKAN', newStatus: 'DRAFT' },
  },
];
