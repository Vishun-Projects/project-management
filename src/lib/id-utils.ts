import { customAlphabet } from 'nanoid';

// Human-readable short ID for tasks (e.g. TASK-A4B2)
const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const nanoid = customAlphabet(alphabet, 4);

export const generateShortId = (prefix: string = 'TASK') => {
  return `${prefix}-${nanoid()}`;
};

export const generateUuid = () => {
  return crypto.randomUUID();
};
