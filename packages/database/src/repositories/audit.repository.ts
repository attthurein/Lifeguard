import type { DatabaseAdapter } from '../connection/types';

export type AuditAction = 'create' | 'update' | 'delete';

export interface AuditLogRecord {
  id: string;
  entity_type: string;
  entity_id: string;
  action: AuditAction;
  changed_at: string;
  change_summary: string | null;
}

/**
 * Records non-sensitive metadata about entity changes.
 * Never pass financial amounts, passwords, PINs, or encryption keys into changeSummary.
 */
export class AuditRepository {
  constructor(private readonly db: DatabaseAdapter) {}

  record(input: {
    id: string;
    entityType: string;
    entityId: string;
    action: AuditAction;
    changeSummary?: string | null;
  }): void {
    this.db.execute(
      `INSERT INTO audit_logs (id, entity_type, entity_id, action, changed_at, change_summary)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        input.id,
        input.entityType,
        input.entityId,
        input.action,
        new Date().toISOString(),
        input.changeSummary ?? null,
      ]
    );
  }

  listByEntity(entityType: string, entityId: string): AuditLogRecord[] {
    return this.db.execute<AuditLogRecord>(
      `SELECT id, entity_type, entity_id, action, changed_at, change_summary
       FROM audit_logs
       WHERE entity_type = ? AND entity_id = ?
       ORDER BY changed_at DESC`,
      [entityType, entityId]
    ).rows;
  }
}
