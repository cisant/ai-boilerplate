// AST selectors for code.md §12 (dates, money and text), kept apart from selectors.mjs because
// they guard values, not file layout. Each message names the section, like the others.

const STANDARDS = '.sdd/knowledge/contexts/code.md';

// Only the forms a selector can see without types; the rest is judgment.
const withMessage = ({ selectors, message }) => selectors.map((selector) => ({ selector, message }));

// A Date built from a string or from local parts depends on how and where the string is parsed
const DATE_MESSAGE = `Date from a string, from local parts or read in the server's zone: use an ISO string with offset validated by Zod, Date.UTC() or the UTC getters (${STANDARDS} §12).`;
export const DATE_SELECTORS = withMessage({
  message: DATE_MESSAGE,
  selectors: [
    "NewExpression[callee.name='Date'] > Literal[raw=/^['\"]/]",
    "NewExpression[callee.name='Date'] > TemplateLiteral",
    "NewExpression[callee.name='Date'][arguments.length>1]",
    "CallExpression[callee.object.name='Date'][callee.property.name='parse']",
    'CallExpression[callee.property.name=/^(get|set)(FullYear|Month|Date|Day|Hours|Minutes|Seconds)$/]',
  ],
});

// A name that ends in a money word is an amount; `priceInCents` names its unit and passes
const MONEY_NAME = '/(price|amount|cost|fee|balance|valor|preco|saldo)$/i';
const MONEY_MESSAGE = `Money is never a float: integer minor units with the unit in the name (priceInCents) or a decimal type (${STANDARDS} §12).`;
const PARSE_NUMBER = ":matches([callee.name=/^(parseFloat|Number)$/], [callee.property.name='parseFloat'])";
export const MONEY_SELECTORS = withMessage({
  message: MONEY_MESSAGE,
  selectors: [
    `TSPropertySignature[key.name=${MONEY_NAME}] > TSTypeAnnotation > TSNumberKeyword`,
    `Identifier[name=${MONEY_NAME}] > TSTypeAnnotation > TSNumberKeyword`,
    `CallExpression${PARSE_NUMBER} > Identifier[name=${MONEY_NAME}]`,
    `CallExpression${PARSE_NUMBER} > MemberExpression[property.name=${MONEY_NAME}]`,
  ],
});

// Case conversion alone misses composed and decomposed forms of the same accented letter
const TEXT_MESSAGE = `Compare text with normalize('NFC') and localeCompare(..., { sensitivity: 'base' }), not by changing case (${STANDARDS} §12).`;
const CASE_CHANGE = '/^to(Locale)?(Lower|Upper)Case$/';
export const TEXT_SELECTORS = withMessage({
  message: TEXT_MESSAGE,
  selectors: [
    `BinaryExpression[operator=/^[!=]==?$/][left.callee.property.name=${CASE_CHANGE}]`,
    `BinaryExpression[operator=/^[!=]==?$/][right.callee.property.name=${CASE_CHANGE}]:not([left.callee.property.name=${CASE_CHANGE}])`,
  ],
});
