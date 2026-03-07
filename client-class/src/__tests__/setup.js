/**
 * Vitest Global Setup
 * Configures testing environment for React components and services
 */

import '@testing-library/jest-dom';

// Mock Firebase
vi.mock('../core/firebase', () => ({
  auth: {
    currentUser: null,
    onAuthStateChanged: vi.fn(),
  },
  googleProvider: {},
}));

// Mock import.meta.env
if (!import.meta.env.VITE_API_URL) {
  import.meta.env.VITE_API_URL = 'http://localhost:5000';
}

// Suppress console.error in tests unless explicitly testing error behavior  
const originalError = console.error;
beforeAll(() => {
  console.error = (...args) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('Warning: ReactDOM.render is no longer supported')
    ) {
      return;
    }
    originalError.call(console, ...args);
  };
});

afterAll(() => {
  console.error = originalError;
});
