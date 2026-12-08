// AST selectors for `no-restricted-syntax`. Each group enforces one section of the code standards
// (`.sdd/knowledge/contexts/code.md`); the message names the section so the fix is one click away.

const STANDARDS = '.sdd/knowledge/contexts/code.md';

const atTopLevel = ({ declaration, message }) => [
  { selector: `Program > ${declaration}`, message },
  { selector: `Program > ExportNamedDeclaration > ${declaration}`, message },
];

// §4: a module-level constant (literal value at the top of a file) lives only in *.constants.ts
const CONSTANT_MESSAGE = `Module constant goes to <subject>.constants.ts in the same layer (${STANDARDS} §4).`;
const LITERAL_TYPES =
  'Literal|TemplateLiteral|ObjectExpression|ArrayExpression|BinaryExpression|UnaryExpression|NewExpression';
const CONST = "VariableDeclaration[kind='const'] > VariableDeclarator";
const CONSTANT_DECLARATORS = [
  `${CONST}[init.type=/^(${LITERAL_TYPES})$/]`,
  // `{...} as const`; skips `globalThis as unknown as X`, whose inner value is not a literal
  `${CONST}[init.type='TSAsExpression'][init.expression.type=/^(${LITERAL_TYPES})$/]`,
  // `{...} satisfies X` and `{...} as const satisfies X`
  `${CONST}[init.type='TSSatisfiesExpression'][init.expression.type=/^(TSAsExpression|${LITERAL_TYPES})$/]`,
];
export const CONSTANT_SELECTORS = CONSTANT_DECLARATORS.flatMap((declaration) =>
  atTopLevel({ declaration, message: CONSTANT_MESSAGE }),
);

// §3: types live only in *.types.ts; a component's props stay next to the component
const TYPE_MESSAGE = `Type goes to <subject>.types.ts (${STANDARDS} §3). Only *Props stays in the component.`;
const TYPE_DECLARATIONS = [
  'TSTypeAliasDeclaration[id.name!=/Props$/]',
  'TSInterfaceDeclaration[id.name!=/Props$/]',
  'TSEnumDeclaration',
];
export const TYPE_SELECTORS = TYPE_DECLARATIONS.flatMap((declaration) =>
  atTopLevel({ declaration, message: TYPE_MESSAGE }),
);

// §3 and §4 hold both ways: constants and types files declare no function
const FUNCTION_MESSAGE = `Constants and types files declare no function (${STANDARDS} §3 and §4).`;
const FUNCTION_DECLARATIONS = [
  'FunctionDeclaration',
  'VariableDeclaration > VariableDeclarator[init.type=/^(ArrowFunctionExpression|FunctionExpression)$/]',
];
export const FUNCTION_SELECTORS = FUNCTION_DECLARATIONS.flatMap((declaration) =>
  atTopLevel({ declaration, message: FUNCTION_MESSAGE }),
);

// §5: an error sentence is meaningful text and goes to a constant; the throw only joins the case values.
// Only constructors (PascalCase ending in Error), so `setFieldError('email')` is not caught.
const ERROR_MESSAGE_MESSAGE = `Error message goes to a constant in <subject>.constants.ts (${STANDARDS} §5).`;
const ERROR_CALL = ':matches(NewExpression, CallExpression)[callee.name=/^([A-Z][A-Za-z]*)?Error$/]';
export const ERROR_MESSAGE_SELECTORS = [
  `${ERROR_CALL} > Literal`,
  `${ERROR_CALL} > TemplateLiteral > TemplateElement[value.raw=/[A-Za-zÀ-ÿ]{2,}/]`,
  `${ERROR_CALL} > BinaryExpression Literal[value=/[A-Za-zÀ-ÿ]{2,}/]`,
].map((selector) => ({ selector, message: ERROR_MESSAGE_MESSAGE }));

// §6: an object Zod schema declares the type it validates, which is what lets a twin schema be found
const ZOD_OBJECT_DECLARATOR = `VariableDeclarator[init.type='CallExpression']:matches(${[
  ":has(CallExpression[callee.object.name='z'][callee.property.name='object'])",
  '[init.callee.property.name=/^(extend|pick|omit|merge|partial|required|strict)$/]',
].join(', ')})`;
const ZOD_OBJECT_MESSAGE = `Object Zod schema declares its type: z.object({...}) satisfies z.ZodType<Type> (${STANDARDS} §6).`;
export const ZOD_OBJECT_SELECTORS = atTopLevel({
  declaration: `VariableDeclaration > ${ZOD_OBJECT_DECLARATOR}`,
  message: ZOD_OBJECT_MESSAGE,
});
