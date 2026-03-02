/**
 * Memoization Utility for Class Components
 * 
 * Provides memoizeOne function that caches the result of expensive computations.
 * Only recomputes when arguments change (shallow equality check).
 * 
 * @example
 * import { memoizeOne } from '@/shared/utils/memoization';
 * 
 * class MyComponent extends React.Component {
 *   getFilteredItems = memoizeOne((items, filter) => {
 *     return items.filter(item => item.status === filter);
 *   });
 *   
 *   render() {
 *     const filtered = this.getFilteredItems(this.props.items, this.props.filter);
 *     return <div>{filtered.map(...)}</div>;
 *   }
 * }
 */

/**
 * Memoize a function - caches the last result and only recomputes when arguments change
 * 
 * @param {Function} fn - Function to memoize
 * @returns {Function} - Memoized version of the function
 */
export function memoizeOne(fn) {
  let lastArgs = [];
  let lastResult;
  let hasResult = false;

  return function (...args) {
    // Check if arguments have changed (shallow comparison)
    if (
      !hasResult ||
      args.length !== lastArgs.length ||
      args.some((arg, index) => arg !== lastArgs[index])
    ) {
      // Recompute
      lastResult = fn.apply(this, args);
      lastArgs = args;
      hasResult = true;
    }

    return lastResult;
  };
}

/**
 * Shallow equality check for objects/arrays
 * 
 * @param {any} a - First value
 * @param {any} b - Second value
 * @returns {boolean} - True if shallowly equal
 */
export function shallowEqual(a, b) {
  if (a === b) return true;
  
  if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null) {
    return false;
  }
  
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  
  if (keysA.length !== keysB.length) return false;
  
  for (let key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key) || a[key] !== b[key]) {
      return false;
    }
  }
  
  return true;
}

/**
 * Deep clone an object (for state updates)
 * Note: Does not handle circular references or special objects (Date, RegExp, etc.)
 * 
 * @param {any} obj - Object to clone
 * @returns {any} - Cloned object
 */
export function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') return obj;
  
  if (Array.isArray(obj)) {
    return obj.map(item => deepClone(item));
  }
  
  const cloned = {};
  for (let key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      cloned[key] = deepClone(obj[key]);
    }
  }
  
  return cloned;
}
