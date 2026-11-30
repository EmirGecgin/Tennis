const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    ignores: ['dist/*', '.expo/*', 'coverage/*', 'supabase/functions/*'],
  },
  {
    // Supabase yalnızca API katmanından kullanılır (ROADMAP 4.3).
    files: ['app/**/*.{ts,tsx}', 'src/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: '@/lib/supabase', message: 'Supabase çağrıları src/api/ içinde olmalı.' },
            {
              name: '@supabase/supabase-js',
              message: 'Supabase çağrıları src/api/ içinde olmalı.',
            },
          ],
        },
      ],
    },
  },
]);
