import type { DatabaseAdapter } from '../connection/types';

export interface HouseholdRecord {
  id: string;
  name: string;
  currency_code: string;
  created_at: string;
  updated_at: string;
}

export interface HouseholdMemberRecord {
  id: string;
  household_id: string;
  display_name: string;
  relationship: 'self' | 'spouse' | 'child' | 'parent' | 'sibling' | 'other';
  is_dependent: number;
  monthly_support_minor: number | null;
  currency_code: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export class HouseholdRepository {
  constructor(private readonly db: DatabaseAdapter) {}

  createHousehold(input: { id: string; name: string; currencyCode: string }): HouseholdRecord {
    const now = new Date().toISOString();
    this.db.execute(
      `INSERT INTO households (id, name, currency_code, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)`,
      [input.id, input.name, input.currencyCode, now, now]
    );
    return this.getHousehold(input.id)!;
  }

  getHousehold(id: string): HouseholdRecord | null {
    return (
      this.db.execute<HouseholdRecord>('SELECT * FROM households WHERE id = ?', [id]).rows[0] ??
      null
    );
  }

  addMember(input: {
    id: string;
    householdId: string;
    displayName: string;
    relationship: HouseholdMemberRecord['relationship'];
    isDependent: boolean;
    monthlySupportMinor?: number | null;
    currencyCode?: string | null;
    notes?: string | null;
  }): HouseholdMemberRecord {
    const now = new Date().toISOString();
    this.db.execute(
      `INSERT INTO household_members
       (id, household_id, display_name, relationship, is_dependent, monthly_support_minor, currency_code, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.id,
        input.householdId,
        input.displayName,
        input.relationship,
        input.isDependent ? 1 : 0,
        input.monthlySupportMinor ?? null,
        input.currencyCode ?? null,
        input.notes ?? null,
        now,
        now,
      ]
    );
    return this.db.execute<HouseholdMemberRecord>(
      'SELECT * FROM household_members WHERE id = ?',
      [input.id]
    ).rows[0]!;
  }

  listMembers(householdId: string): HouseholdMemberRecord[] {
    return this.db.execute<HouseholdMemberRecord>(
      'SELECT * FROM household_members WHERE household_id = ? ORDER BY created_at ASC',
      [householdId]
    ).rows;
  }
}
