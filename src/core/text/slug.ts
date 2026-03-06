const normalizeWhitespace = (value: string): string => {
  return value.trim().replace(/\s+/g, ' ');
};

export const toSlug = (value: string): string => {
  const normalized = normalizeWhitespace(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return normalized.length > 0 ? normalized : 'store';
};
