# Publication policy

Treat every committed file as readable by anyone with repository access. Draft filtering protects rendered output. It does not hide files in source control. Keep restricted material outside the project entirely. Use a private source repository for unpublished writing and inspect visibility before uploading anything.

## Review each entry and attachment

- [ ] Verify commands, code, calculations, assumptions and version constraints against approved references. Label synthetic examples, expected values and observations separately.
- [ ] Check that every claimed result has evidence. For the Packet Tracer prototype, generation alone cannot establish network behavior or save-and-reopen reliability.
- [ ] Remove employer configurations, internal addresses, credentials, tokens, customer and employee data, private repository links, monitoring captures and operational telemetry. Inspect screenshots, embedded metadata, archive members, SVG source and device files.
- [ ] Use isolated lab data and documentation address ranges. Keep instructor solutions, answer keys and private assessments out of the repository.
- [ ] Confirm copyright, licensing, approval for redistribution and source attribution. Link to original documentation and books. Do not upload unauthorized copies.
- [ ] Provide descriptive alternative text, logical headings, readable tables, named links and usable code. Inspect both themes and a narrow screen. Test the keyboard and search.
- [ ] Finish descriptions, dates, tags, status, relationships and sources. Remove prompts and placeholders. Review the generated preview and downloadable files.
- [ ] Run `npm run verify`. The scan checks common keys, credential patterns and prohibited public paths. It cannot recognize all secrets or interpret binary content. Check `git status --short` and `git diff --cached` before committing.

## Asset approval

Inspect each new or changed image in full, including text in the background, metadata and distribution rights. Keep rejected material outside the checkout. After owner approval run `shasum -a 256 path/to/file` and record the exact repository path and lowercase digest in `scripts/reviewed-media.json`. Review that diff with the asset. Commit both together. This applies to approved Studio attachments too. The scanner rejects unknown binary files, mismatched media and static overrides of generated social cards. Never add a digest just to silence a failure.

The same scan runs in the local hook and on GitHub. CI checks the checkout after upload. Inspect every intermediate commit locally before pushing. For an accidental exposure follow [containment and recovery](operations.md).

## Release

Only publish after the owner approves the destination, visibility and content. Run Git commands from the root of `knowledge-base`. Confirm the intended repository with `git rev-parse --show-toplevel` before staging.

1. Keep private working files outside Git. Check the full history before making any source repository public. The draft blog outlines are source files too.
2. Set the full approved HTTPS address in the GitHub Actions variable `SITE_URL`. Include the project subpath when applicable. Set Pages to use GitHub Actions and configure the required branch and environment controls in [operations](operations.md).
3. Check the published branch and run the workflow manually with deployment enabled on main. Only the verified `dist/` directory is uploaded. On other hosts, export the same `SITE_URL`, run `npm run verify` and upload only the output directory.
4. Verify a deep link, search result, sitemap, RSS feed, image URL and LinkedIn preview on the actual hostname. Search engines read robots.txt from the origin root. Coordinate the root file separately on shared subpath hosting.
5. For a content correction, update the entry, revision date and evidence, then verify and release again. For an accidental disclosure remove the public artifact promptly, revoke exposed credentials, notify the responsible owner and address repository history and cached copies before redeployment.
