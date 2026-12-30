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

/** Los correos no leen hojas de estilo (spec 005): sus valores en línea los vigila `mail-tokens.test.ts`. */
const MAIL_SYNTAX = CONSTITUTION_SYNTAX.filter((r) => r.selector !== "JSXAttribute[name.name='style']")

/**
 * P10 en el servidor: el SQL se arma por partes (`[...].join(' ')`), así que se vigila cada parte y no
 * solo `prepare` (/review 002 R4). El SQL vive en `sql`, `algoSql`, una constante en mayúsculas o la
 * propiedad `sql`; sus partes son textos fijos, otras piezas de SQL o `placeholders(n)`.
 */
const SQL_NAME = '/^(sql|\\w+Sql|[A-Z][A-Z0-9_]*)$/'
const SQL_PIECE = `Literal, TemplateElement, TemplateLiteral, Identifier[name=${SQL_NAME}], MemberExpression[property.name='sql'], CallExpression[callee.name='placeholders'], CallExpression[callee.object.name='where'][callee.property.name='join']`
const SQL_HOMES = [
  `VariableDeclarator[id.name=${SQL_NAME}]`,
  "Property[key.name='sql']",
  "CallExpression[callee.object.name='where'][callee.property.name='push']",
]
/** El texto directo en `prepare` ya lo cubre `CONSTITUTION_SYNTAX`; aquí falta el arreglo. */
const SQL_ARRAY_HOMES = [...SQL_HOMES, "CallExpression[callee.property.name='prepare']"]
const SQL_MESSAGE = 'P10: parte de SQL que no es fija. Usa un marcador ? y bind(valor).'
const SQL_SYNTAX = [
  ...SQL_HOMES.flatMap((home) => [
    { selector: `${home} > TemplateLiteral > :not(${SQL_PIECE})`, message: SQL_MESSAGE },
    { selector: `${home} > BinaryExpression`, message: SQL_MESSAGE },
  ]),
  { selector: `VariableDeclarator[id.name='where'] > ArrayExpression > :not(${SQL_PIECE})`, message: SQL_MESSAGE },
  { selector: `VariableDeclarator[id.name='where'] > ArrayExpression > TemplateLiteral > :not(${SQL_PIECE})`, message: SQL_MESSAGE },
  ...SQL_ARRAY_HOMES.flatMap((home) => [
    { selector: `${home} > CallExpression[callee.property.name='join'] > MemberExpression > ArrayExpression > :not(${SQL_PIECE})`, message: SQL_MESSAGE },
    { selector: `${home} > CallExpression[callee.property.name='join'] > MemberExpression > ArrayExpression > TemplateLiteral > :not(${SQL_PIECE})`, message: SQL_MESSAGE },
  ]),
  { selector: `AssignmentExpression[left.name=${SQL_NAME}]`, message: 'P10: el SQL no se reasigna; ármalo de una vez con partes fijas.' },
  {
    selector: `CallExpression[callee.property.name='prepare'] > Identifier.arguments:not([name=${SQL_NAME}])`,
    message: 'P10: el SQL que recibe prepare se llama sql o termina en Sql, para que esta regla lo revise.',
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
    files: ['src/server/**/*.{ts,tsx}'],
    rules: { 'no-restricted-syntax': ['error', ...CONSTITUTION_SYNTAX, ...SQL_SYNTAX] },
  },
  {
    files: ['src/server/mail/templates.tsx'],
    rules: { 'no-restricted-syntax': ['error', ...MAIL_SYNTAX, ...SQL_SYNTAX] },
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
