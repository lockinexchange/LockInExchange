import { sbRest } from '@/lib/supabase/server-rest';

export interface SecurityAuditEntry {
  actorId?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  status?: 'success' | 'denied' | 'error';
  ip?: string | null;
  metadata?: Record<string, unknown>;
  createdAt?: string;
}

const globalForAudit = globalThis as unknown as { __securityAuditBuffer?: SecurityAuditEntry[] };
const auditBuffer: SecurityAuditEntry[] = globalForAudit.__securityAuditBuffer ?? [];
if (process.env.NODE_ENV !== 'production') {
  globalForAudit.__securityAuditBuffer = auditBuffer;
}

export function getInMemorySecurityAudits(): SecurityAuditEntry[] {
  return [...auditBuffer];
}

export async function recordSecurityAudit(entry: SecurityAuditEntry): Promise<void> {
  const now = new Date().toISOString();
  const record: SecurityAuditEntry = {
    ...entry,
    status: entry.status || 'success',
    createdAt: now,
  };

  auditBuffer.unshift(record);
  if (auditBuffer.length > 200) auditBuffer.length = 200;

  try {
    await sbRest('audit_logs', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        actor_id: entry.actorId && /^[0-9a-f-]{36}$/i.test(entry.actorId) ? entry.actorId : null,
        actor_role: entry.actorRole || 'system',
        action: entry.action,
        entity_type: entry.targetType,
        entity_id: entry.targetId || null,
        metadata: {
          actorEmail: entry.actorEmail || null,
          status: record.status,
          ip: entry.ip || null,
          ...(entry.metadata || {}),
        },
        created_at: now,
      }),
    });
  } catch {
    // Non-blocking audit write
  }
}
