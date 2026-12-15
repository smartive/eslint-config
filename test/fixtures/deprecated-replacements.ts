const path = require('node:path');

export const double = (value: number): number => {
  const result = value * 2;
  return result;
};

export const join = (a: string, b: string): string => path.join(a, b);;
