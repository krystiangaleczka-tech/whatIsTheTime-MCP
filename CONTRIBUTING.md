Contributing Guidelines

- Do not commit vendored dependencies or build artifacts.
  - Exclude `node_modules/`, lock files, and any build output.
- Use the provided `.gitignore` and keep it up to date.
- Prefer small, focused PRs with clear descriptions.
- Add or update documentation when you change behavior.
- Run smoke tests before pushing:
  - `npm test` for MCP stdio checks
  - Optionally: `node test_tools.js`
- For history hygiene, if dependencies slip into history, rewrite using `git filter-repo`:
  - `git filter-repo --invert-paths --path node_modules --path package-lock.json`

