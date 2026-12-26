// Give template expressions a concrete return type for typed ESLint rules.
// This only applies to the Astro parser. Astro checks its own JSX types separately.
declare namespace JSX {
  type Element = HTMLElement;
}
