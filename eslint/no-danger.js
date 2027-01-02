// No code of this package writes HTML into the page (design-code-first.md section 5.3): a value from the server is
// drawn as React elements or as text, never as markup. This is what `react/no-danger` does, written with ESLint's own
// `no-restricted-syntax`, so no plugin is needed. `astryx-imports.js` adds these selectors to its own list, because
// one rule has one list.

const message =
  'Never write HTML into the page (no innerHTML, outerHTML, insertAdjacentHTML or dangerouslySetInnerHTML). Draw React elements or text.';

/** @type {{ selector: string, message: string }[]} */
export const dangerSelectors = [
  { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message },
  { selector: "Property[key.name='dangerouslySetInnerHTML']", message },
  {
    selector: 'MemberExpression[property.name=/^(innerHTML|outerHTML|insertAdjacentHTML)$/]',
    message,
  },
  {
    selector: 'MemberExpression[property.value=/^(innerHTML|outerHTML|insertAdjacentHTML)$/]',
    message,
  },
];
