// Internal Next.js path: if an upgrade moves this file the build fails, so the list cannot go missing silently.
import { HTML_LIMITED_BOT_UA_RE } from 'next/dist/shared/lib/router/utils/html-bots';

/**
 * Crawlers that get title, canonical and robots in `<head>` instead of streamed into `<body>`.
 *
 * Google only accepts `rel="canonical"` in `<head>`. Next's default list leaves out Googlebot
 * because it runs JavaScript, but the tags stay in `<body>` after hydration too. That is the
 * likely reason Search Console reported "User-declared canonical: None" on product pages.
 * Its "Test live URL" tool uses Google-InspectionTool, which is on the default list, so that
 * test alone does not show the problem.
 *
 * `Googlebot` also matches Googlebot-Image, -News and -Video. Setting `htmlLimitedBots` replaces
 * Next's list, so the default is kept here. Shoppers are left out on purpose: waiting for
 * metadata would hold back their first byte.
 */
export const HTML_LIMITED_BOTS = new RegExp(`${HTML_LIMITED_BOT_UA_RE.source}|Googlebot`, 'i');
