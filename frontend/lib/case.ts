// Backend snake_case, frontend camelCase ishlatadi.
// Bu yordamchilar obyekt kalitlarini (ichma-ich) bir uslubdan boshqasiga o'giradi.

const toCamel = (key: string) =>
  key.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());

const toSnake = (key: string) =>
  key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

// FormData, Date, File kabi maxsus obyektlarga tegilmaydi
const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (value === null || typeof value !== "object") return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

const convertKeys = (value: unknown, convert: (key: string) => string): unknown => {
  if (Array.isArray(value)) return value.map((item) => convertKeys(item, convert));
  if (!isPlainObject(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [convert(key), convertKeys(item, convert)])
  );
};

export const camelizeKeys = (value: unknown) => convertKeys(value, toCamel);
export const snakeizeKeys = (value: unknown) => convertKeys(value, toSnake);
