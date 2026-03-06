import type {
  TemplateCreateBody,
  TemplateListQuery,
} from './template.schemas';

export type TemplateItem = {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
};

export type TemplateListResult = {
  items: TemplateItem[];
  total: number;
};

export class TemplateService {
  async list(query: TemplateListQuery): Promise<TemplateListResult> {
    const now = new Date().toISOString();

    const allItems: TemplateItem[] = [
      {
        id: crypto.randomUUID(),
        name: 'sample-item',
        description: 'Template data from service layer',
        created_at: now,
        updated_at: now,
      },
    ];

    const normalizedQuery = query.q?.toLowerCase();
    const filteredItems = normalizedQuery
      ? allItems.filter((item) =>
          item.name.toLowerCase().includes(normalizedQuery)
        )
      : allItems;

    const startIndex = (query.page - 1) * query.pageSize;
    const endIndex = startIndex + query.pageSize;

    return {
      items: filteredItems.slice(startIndex, endIndex),
      total: filteredItems.length,
    };
  }

  async create(input: TemplateCreateBody): Promise<TemplateItem> {
    const now = new Date().toISOString();

    return {
      id: crypto.randomUUID(),
      name: input.name,
      description: input.description ?? null,
      created_at: now,
      updated_at: now,
    };
  }
}
