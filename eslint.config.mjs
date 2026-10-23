import { config } from '@n8n/node-cli/eslint';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig(
  // Tests and tooling never ship; n8n's verification scan skips them too.
  globalIgnores(['test', 'coverage', 'vitest.config.ts']),
  config,
  {
    files: ['**/*.ts'],
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
);
