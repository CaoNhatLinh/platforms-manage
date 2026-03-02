/**
 * HOC Composition Utility
 * 
 * Composes multiple Higher-Order Components into a single HOC.
 * Reduces nesting hell and improves readability.
 * 
 * @example
 * // Before:
 * export default withRouter(withUser(withApiState(MyComponent)));
 * 
 * // After:
 * import { compose } from '@/shared/hoc/compose';
 * export default compose(
 *   withRouter,
 *   withUser,
 *   withApiState
 * )(MyComponent);
 */

/**
 * Compose multiple HOCs into a single HOC
 * Applies HOCs from left to right (first HOC wraps the component, second wraps the first, etc.)
 * 
 * @param {...Function} hocs - HOC functions to compose
 * @returns {Function} - Composed HOC function
 */
export function compose(...hocs) {
  if (hocs.length === 0) {
    return (Component) => Component;
  }

  if (hocs.length === 1) {
    return hocs[0];
  }

  return (Component) => {
    return hocs.reduceRight((acc, hoc) => hoc(acc), Component);
  };
}

/**
 * Helper to set display name for HOCs (better debugging in React DevTools)
 * 
 * @param {string} hocName - Name of the HOC
 * @param {React.Component} Component - Component being wrapped
 * @returns {string} - Display name for DevTools
 * 
 * @example
 * function withUser(Component) {
 *   class WithUser extends React.Component {
 *     // ... HOC logic
 *   }
 *   WithUser.displayName = getDisplayName('WithUser', Component);
 *   return WithUser;
 * }
 */
export function getDisplayName(hocName, Component) {
  return `${hocName}(${Component.displayName || Component.name || 'Component'})`;
}

export default compose;
