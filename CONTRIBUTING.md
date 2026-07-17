# Contributing to Markdownviewer

Thanks for helping improve Markdownviewer. Keep each change focused, verifiable, and safe for people who use the hosted app with their own documents.

## Before you start

Small fixes to documentation, tests, or an isolated bug may go directly to a pull request. For a new feature, behavior change, data-handling change, or broad refactor, open an issue first so the problem and scope can be agreed before implementation.

Do not bundle unrelated cleanup into the same pull request. Add or update tests for changed behavior and keep user-facing documentation aligned with the implementation.

## Local setup

Install a current Node.js release and npm, then install dependencies:

    npm install

Start the development server:

    npm run dev

## Verification

Run the smallest relevant test file while developing:

    npm test -- tests/path/to/relevant.test.ts

Before requesting review, run the complete test suite:

    npm test

Then verify the production webpack build:

    npm run build -- --webpack

Include the commands and results in the pull request. Add screenshots for visible interface changes.

## Security and privacy

Explain any security or privacy impact, especially for changes to remote imports, conversion, sharing, storage, analytics, or credentials.

Do not commit secrets or tokens. Do not include user content, real private URLs, or production data in code, fixtures, screenshots, issues, or pull requests. Use small synthetic examples and redact logs before sharing them.

Do not disclose vulnerability details or exploitable payloads in a public issue. The repository does not publish a private reporting channel until one has been confirmed by the maintainer.

## Documentation and release impact

Update README.md when setup, behavior, limitations, or data handling changes. Update CHANGELOG.md for user-visible changes. In the pull request, state the docs and release impact even when no update is needed; do not claim a tag or GitHub Release was updated unless that separate action actually happened.
