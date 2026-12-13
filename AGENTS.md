# Engineering Hub

- Keep this a standalone static Astro project. Do not touch sibling or parent repositories. Publishing, pushing and deployment need Pascal's approval.
- Read docs/architecture.md and docs/design.md before changing layouts. Reuse the shell, tokens, route helpers and shared content components. Verify real browser captures at phone, tablet and desktop widths, in both themes. Check keyboard focus, overflow, reading measure and contrast.
- Prefer portable Markdown, stable keys and typed schemas. Keep domain, profile and publication data editable. Use the shared visibility rules everywhere including feeds and search. Never infer personal milestones, credentials, project results or contact details. Review docs/publication.md before adding assets or changing draft status.
- Studio binds only to loopback. Keep editorial working copies, journal data, private artifacts and credentials out of Git and the public build. Use synthetic fixtures for workspace tests. Validate the Git index with npm run scan before committing. Do not assume a simulator result applies to a different artifact digest.
- Use Node 24, npm ci and npm run verify. Install Playwright Chromium first. Include tests for changed behavior. Check a repository subpath build after routing changes. Document important tradeoffs and keep the author guide current.
