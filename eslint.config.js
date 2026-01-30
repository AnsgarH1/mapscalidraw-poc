import antfu from '@antfu/eslint-config'
import pluginSonarJs from 'eslint-plugin-sonarjs'

export default antfu({
  react: true,
  ignores: ['**/*.md', '**/*.gen.ts'],
}, {
  plugins: [pluginSonarJs],
  rules: {
    'func-style': ['error', 'expression'],
    'antfu/top-level-function': 'off', // Conflicts with func-style: expression
    'ts/explicit-function-return-type': ['off'],
    'perfectionist/sort-imports': ['error', {
      tsconfigRootDir: '.',
    }],
    'unicorn/filename-case': ['error', {
      case: 'kebabCase',
      ignore: ['^.*\\.md$'],
    }],
  },
}, {
  // Exclude shadcn/ui components from func-style rule (auto-generated)
  files: ['src/components/ui/**/*.tsx'],
  rules: {
    'func-style': 'off',
  },
})
