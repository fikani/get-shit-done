# Secret Audit with Cursor CLI

This page describes how to audit a repository for security vulnerabilities and secrets exposure using Cursor CLI.

## Features
- Scan for potential secrets
- Detect risky workflow patterns
- Propose security fixes

## Example Workflow (`secret-audit.yml`)

```yaml
name: Secret Audit
on:
  schedule:
    - cron: '0 0 * * *'
  workflow_dispatch:

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Install Cursor CLI
        run: curl https://cursor.com/install -fsS | bash
      - name: Run Audit
        env:
          CURSOR_API_KEY: ${{ secrets.CURSOR_API_KEY }}
        run: |
          agent -p "Perform a security audit of the repository, looking for exposed secrets and risky patterns."
```
