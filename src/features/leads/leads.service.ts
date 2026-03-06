import { AppError, ERROR_CODES } from '../../core/http/errors';
import type { SysApiRepository } from '../../db/repositories';
import type { LeadsListQuery, UpdateLeadStatusRequest } from './leads.schemas';

export type LeadView = {
  id: string;
  owner_name: string;
  shop_name: string;
  phone: string;
  email: string;
  desired_plan: 'standard' | 'plus';
  note: string | null;
  status: 'new' | 'contacted' | 'converted' | 'rejected';
  created_at: string;
  updated_at: string;
};

export type LeadsListResult = {
  items: LeadView[];
  total: number;
};

export class LeadsService {
  constructor(private readonly repository: SysApiRepository) {}

  async list(query: LeadsListQuery): Promise<LeadsListResult> {
    const [rows, total] = await Promise.all([
      this.repository.listLeads(query),
      this.repository.countLeads(query),
    ]);

    return {
      items: rows.map((row) => ({
        id: row.id,
        owner_name: row.owner_name,
        shop_name: row.shop_name,
        phone: row.phone,
        email: row.email,
        desired_plan: row.desired_plan,
        note: row.note,
        status: row.status,
        created_at: row.created_at,
        updated_at: row.updated_at,
      })),
      total,
    };
  }

  async updateStatus(id: string, input: UpdateLeadStatusRequest): Promise<void> {
    const current = await this.repository.findLeadById(id);
    if (!current) {
      throw new AppError({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Lead not found.',
        status: 404,
      });
    }

    await this.repository.updateLeadStatus(
      id,
      input.status,
      new Date().toISOString()
    );
  }

  async getById(id: string): Promise<LeadView> {
    const row = await this.repository.findLeadById(id);
    if (!row) {
      throw new AppError({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Lead not found.',
        status: 404,
      });
    }

    return {
      id: row.id,
      owner_name: row.owner_name,
      shop_name: row.shop_name,
      phone: row.phone,
      email: row.email,
      desired_plan: row.desired_plan,
      note: row.note,
      status: row.status,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }

  async updateStatusAndGet(
    id: string,
    input: UpdateLeadStatusRequest
  ): Promise<LeadView> {
    await this.updateStatus(id, input);
    return this.getById(id);
  }
}
