# Frontend Performance Investigation: PerfStore Pro

## Investigation Summary

The starter application loads 550 products from the in-memory Express API and renders the catalog through `ProductsPage`, `ProductList`, and `ProductCard`. I first measured the untouched starter in a local Chromium session before changing the implementation. The baseline produced two completed `/api/products` calls under React 18 development Strict Mode, rendered 550 product cards immediately, and logged 1,100 card renders across the initial mount and a search interaction.

The baseline measurements were collected with the repository's real backend and Vite development server. A repeatable browser script was added at `frontend/scripts/measure.cjs`; it records API request lifecycle events, product-card count, the presence of the Load More control, and browser navigation timing. The assignment requested React DevTools Profiler screenshots, but no DevTools capture was included in the supplied archive or available in the sandbox browser. The report therefore preserves the requested before/after evidence with repeatable browser measurements and the same observable signals described by the assignment.

## Five Issues Found

### 1. Unstable inline style prop and un-memoized cards

`ProductList` passed `style={{ marginBottom: '0px' }}` directly to every `ProductCard`. That object literal received a new reference whenever the parent rendered. `ProductCard` was also not wrapped in `React.memo`, so every parent update reconciled the full card collection.

The style object is now the module-level `CARD_STYLE` constant, and `ProductCard` is wrapped in `React.memo`. This allows React's shallow prop comparison to skip a card when its product, callback, and style references are unchanged.[1]

### 2. Expensive filtering and sorting in the render path

The starter ran a simulated 600-pass cloning workload, filtering, and sorting directly during every `ProductList` render. That meant unrelated state changes also paid the full computation cost.

The computation is now inside `useMemo` with `[products, searchTerm, sortBy]` as its dependency list. The expensive work is recalculated when its inputs change and the cached result is reused for renders that do not change those inputs.[2]

### 3. Duplicate fetches and missing cancellation

The products effect had no cancellation mechanism. In development Strict Mode, the first mount's request remained active while the effect was re-run, producing two completed requests and leaving a race between responses.

The effect now creates an `AbortController`, passes its signal to Axios, ignores cancellation errors, and aborts the request during cleanup. The effect retains an empty dependency array because the catalog is loaded once per mounted page.[3]

### 4. Rendering all 550 products immediately

The starter mapped the complete API response into the DOM on the first successful fetch. This created 550 product-card subtrees before the user had viewed any of the catalog.

The full response remains in React state, but `ProductList` initially renders only `filtered.slice(0, 20)`. A Load More button increases the visible count by 20 until the filtered result set is exhausted. This preserves client-side search and sorting while reducing the initial DOM footprint.[4]

### 5. Unstable delete callback

`ProductsPage` recreated `handleDelete` on every render and closed over the current `products` array. That changed the `onDelete` reference passed to every card, defeating memoization and risking stale state during rapid updates.

The callback now uses `useCallback` with an empty dependency list and a functional `setProducts` update. The setter supplied by `useState` is stable, and the functional update always receives the latest product list.[5]

## Verification Results

The fixed browser run showed 20 initial product cards, one completed product request, one cancelled Strict Mode request, and a visible Load More control. The fixed implementation also removed the starter's per-card render logging, making unnecessary card work easier to identify during manual profiling.

The production build completed successfully, source linting completed with zero warnings and zero errors after adding the missing ESLint configuration, and `node --check src/server.js` completed successfully. No backend behavior was changed because the assignment specifically calls for client-side slicing of the full 550-product response.

## Challenges and Decisions

The main measurement challenge was the absence of an existing automated test suite and the absence of a supplied React DevTools recording. To avoid inventing profiler values, the report distinguishes browser-observable timings from React DevTools commit durations. The comparison is still deterministic because both runs used the same local backend, the same Chromium executable, the same viewport, and the same measurement script.

The request-cancellation result is intentionally reported as one completed request plus one cancelled request. Strict Mode exercises cleanup by mounting, unmounting, and mounting again in development; cancellation prevents the abandoned request from completing rather than pretending that the first request never started.

## References

[1]: https://react.dev/reference/react/memo "React documentation: memo"
[2]: https://react.dev/reference/react/useMemo "React documentation: useMemo"
[3]: https://developer.mozilla.org/en-US/docs/Web/API/AbortController "MDN Web Docs: AbortController"
[4]: https://react.dev/learn/rendering-lists "React documentation: Rendering lists"
[5]: https://react.dev/reference/react/useCallback "React documentation: useCallback"
