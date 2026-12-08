const shared = { transform: {}, testEnvironment: 'node', testTimeout: 45000 };
export default {
  testTimeout: 60000,
  projects: [
    { ...shared, displayName: 'unit', testMatch: ['<rootDir>/tests/unit/**/*.test.js'] },
    { ...shared, displayName: 'integration', testMatch: ['<rootDir>/tests/integration/**/*.test.js'] },
  ],
  collectCoverageFrom: ['src/backend/services/**/*.js'],
  coverageProvider: 'v8', coverageDirectory: 'coverage/unit',
  coverageReporters: ['text', 'json-summary', 'html', 'lcov'],
  coverageThreshold: { global: { statements: 85, branches: 75 } },
};
