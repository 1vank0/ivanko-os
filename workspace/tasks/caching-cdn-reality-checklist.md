# Caching & CDN Reality Checklist

Captured: 2026-05-24
Source: Ivan

## Principle
Caching and CDN are required for speed, SEO, reliability, and cost control. Public pages must be fast. Internal reads must avoid waste. Cache invalidation must happen automatically when content changes.

## Required

- CDN for public pages
- Image optimization
- Cached service pages
- Cached city pages
- Cached blog pages
- Cached sitemap
- Cached schema output
- Internal cache for common database reads
- Cache invalidation when content changes

## Build Gate
Before any public content, SEO page, blog page, service page, city page, image, sitemap, schema output, or repeated database read is production-enabled, the system must answer:

1. Is this public, internal, or private data?
2. Can it be cached safely without exposing private tenant data?
3. What CDN/cache layer serves it?
4. What is the cache TTL?
5. What event invalidates the cache?
6. Does content publishing trigger sitemap/schema/page invalidation?
7. Are images optimized and served in modern formats where possible?
8. Are city/service/blog pages statically generated, server-rendered, or dynamically cached?
9. What database reads are cached internally?
10. How is stale or incorrect content purged?
11. Where are cache hits, misses, and invalidations logged?

If a cache can serve stale business-critical content, leak private data, or fail without invalidation, it does not ship.
