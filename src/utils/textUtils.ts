export const recursiveSafeText = (val: unknown): string => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    if (Array.isArray(val)) return val.map(recursiveSafeText).join(', ');

    // Priority keys
    const keys = [
      'text',
      'char',
      'value',
      'label',
      'clue',
      'title',
      'word',
      'name',
      'content',
      'data',
      'val',
    ];
    for (const key of keys) {
      if ((val as Record<string, unknown>)[key] !== undefined && (val as Record<string, unknown>)[key] !== null) return recursiveSafeText((val as Record<string, unknown>)[key]);
    }

    // If no priority keys, try any string property
    for (const key in val) {
      if (typeof (val as Record<string, unknown>)[key] === 'string') return (val as Record<string, unknown>)[key] as string;
    }

    try {
      return JSON.stringify(val);
    } catch  {
      return '';
    }
  }
  return String(val);
};
