# Performance Fix Report: PerfStore Pro

## Baseline Measurements (Broken Repo)

**Recorded:** 2026-08-20

**Application data:** 550 products from the local Express in-memory generator.

**Measurement method:** Repeatable headless Chromium run using `frontend/scripts/measure.cjs`, with the same 1440×1000 viewport, Vite development server, and backend for both runs. The script observes network lifecycle events, product-card DOM count, the Load More control, navigation-to-populated-catalog time, and starter card-render logs. React DevTools Profiler was not available in the supplied repository or sandbox browser, so no synthetic Profiler commit duration is presented as an actual measurement.

## Results Table

| Metric | Before: broken starter | After: fixed implementation |
|---|---:|---:|
| Navigation to populated catalog (ms) | 879 | 377 |
| Completed `/api/products` calls on mount | 2 | 1 |
| Cancelled `/api/products` calls on mount | 0 | 1 expected Strict Mode cleanup |
| Product cards in initial DOM | 550 | 20 |
| Product cards after the scripted search interaction | 550 | 20 |
| Starter `ProductCard` render logs across initial load and search | 1,100 | 0; logging removed after memoization |
| Load More control | Not present | Present when more matches remain |
| Synchronous input event dispatch (ms) | 0.9 | 1.3 |

The initial-load timing is a browser navigation-to-populated-catalog measurement rather than a React DevTools commit duration. It improved by 57.1% in this run, while the DOM product-card count decreased by 96.4%. The completed request count decreased from two to one; the fixed run also showed the expected cancelled first Strict Mode request, demonstrating that cleanup is active rather than silently omitted.

## Five Fixes Applied

1. **Stable prop references and memoized cards.** The inline style literal was replaced by a module-level `CARD_STYLE` constant, and `ProductCard` is wrapped in `React.memo`.
2. **Memoized expensive computation.** The 600-pass cloning, filter, and sort pipeline now runs inside `useMemo` with `[products, searchTerm, sortBy]` dependencies.
3. **Abortable mount fetch.** `ProductsPage` creates an `AbortController`, passes its signal to Axios, ignores cancellation errors, and aborts on effect cleanup.
4. **Client-side pagination.** Only the first 20 filtered products are rendered initially; Load More adds 20 at a time while keeping the full response in state.
5. **Stable delete callback.** `handleDelete` uses `useCallback` and a functional state update, so its reference remains stable across unrelated parent renders.

## Profiler and Network Findings

The starter's render logs reported 550 `ProductCard` renders on the initial response and another 550 during the scripted search interaction. The fixed implementation no longer emits the diagnostic render log, and only 20 cards are mounted initially. Network instrumentation observed two completed starter requests, versus one completed and one cancelled request after the AbortController fix.

The browser run also confirmed the pagination contract: the fixed page displays 20 product cards initially and exposes a Load More button when more filtered results are available. The search interaction retained the 20-card DOM ceiling.

## Validation

`npm run build` completed successfully. `npm run lint` completed with zero warnings and zero errors after adding the missing ESLint configuration and ignoring generated `dist/` output. `node --check backend/src/server.js` completed successfully. The measurement script completed successfully against both the untouched starter and the fixed implementation.

## Interpretation

The largest measurable improvement comes from reducing the initial DOM footprint from 550 product cards to 20. Stable references and `React.memo` prevent unchanged cards from being forced through reconciliation, `useMemo` prevents the expensive pipeline from running on unrelated renders, and `useCallback` keeps the delete handler compatible with memoization. AbortController cleanup removes the abandoned Strict Mode request from the completed-request path and prevents stale responses from updating an unmounted page.

## References

[1]: https://react.dev/reference/react/memo "React documentation: memo"
[2]: https://react.dev/reference/react/useMemo "React documentation: useMemo"
[3]: https://developer.mozilla.org/en-US/docs/Web/API/AbortController "MDN Web Docs: AbortController"
[4]: https://react.dev/reference/react/useCallback "React documentation: useCallback"
