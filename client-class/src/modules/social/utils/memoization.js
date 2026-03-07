export const memoizeOne = (fn) => {
  let lastArgs = [];
  let lastResult;
  let hasResult = false;

  return function (...args) {
    if (
      !hasResult ||
      args.length !== lastArgs.length ||
      args.some((arg, index) => arg !== lastArgs[index])
    ) {
      lastResult = fn.apply(this, args);
      lastArgs = args;
      hasResult = true;
    }

    return lastResult;
  };
};

export const shallowEqual = (a, b) => {
  if (a === b) return true;
  
  if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null) {
    return false;
  }
  
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  
  if (keysA.length !== keysB.length) return false;
  
  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key) || a[key] !== b[key]) {
      return false;
    }
  }
  
  return true;
};

export const deepClone = (obj) => {
  if (obj === null || typeof obj !== 'object') return obj;
  
  if (Array.isArray(obj)) {
    return obj.map(item => deepClone(item));
  }
  
  const cloned = {};
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      cloned[key] = deepClone(obj[key]);
    }
  }
  
  return cloned;
};
