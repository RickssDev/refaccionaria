import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

/** Reglas de la constitución que se expresan como sintaxis prohibida. */
const CONSTITUTION_SYNTAX = [
  {
    selector:
      "CallExpression[callee.property.name=/^(prepare|exec)$/][arguments.0.type='TemplateLiteral'][arguments.0.expressions.length>0]",
    message: 'P10: SQL con texto interpolado. Usa prepare(sql).bind(valores).',
  },
  {
    selector: "CallExpression[callee.property.name=/^(prepare|exec)$/][arguments.0.type='BinaryExpression']",
    message: 'P10: SQL armado por concatenación. Usa prepare(sql).bind(valores).',
  },
  {
    selector: "CallExpression[callee.property.name=/^(toFixed|toPrecision)$/]",
    message: 'P11: dinero en centavos enteros; formatea con el helper de dinero, no con toFixed ni toPrecision.',
  },
  {
    selector: "CallExpression[callee.name='parseFloat']",
    message: 'P11: dinero en centavos enteros; no uses parseFloat.',
  },
  {
    selector: "CallExpression[callee.object.name='Number'][callee.property.name='parseFloat']",
    message: 'P11: dinero en centavos enteros; no uses Number.parseFloat.',
  },
  {
    selector: "JSXAttribute[name.name='style']",
    message: 'P21: sin estilos en línea; usa clases con tokens del sistema de diseño.',
  },
]

export default tseslint.config(
  {
    ignores: [
      'dist/',
      'node_modules/',
      '.wrangler/',
      'worker-configuration.d.ts',
      'test-node/fixtures/',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/client/**/*.{ts,tsx}'],
    ...reactHooks.configs.flat.recommended,
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['src/**/*.{ts,tsx}', 'test/**/*.{ts,tsx}'],
    rules: { 'no-restricted-syntax': ['error', ...CONSTITUTION_SYNTAX] },
  },
  {
    // P14: los logs pasan por el logger estructurado.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/server/observability/logger.ts'],
    rules: { 'no-console': 'error' },
  },
  {
    files: ['*.{js,ts}', 'scripts/**/*.{js,mjs,ts}', 'test-node/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
)
