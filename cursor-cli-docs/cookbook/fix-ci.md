# Fix CI Failures with Cursor CLI

This page details how to fix CI failures using Cursor CLI in GitHub Actions. The workflow analyzes failures, makes targeted fixes, and creates a fix branch.

## Example Workflow (`fix-ci.yml`)

```yaml
name: Fix CI Failures
on:
  workflow_run:
    workflows: ["Test"]
    types: [completed]

jobs:
  fix:
    if: ${{ github.event.workflow_run.conclusion == 'failure' }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Install Cursor CLI
        run: curl https://cursor.com/install -fsS | bash
      - name: Fix Failures
        env:
          CURSOR_API_KEY: ${{ secrets.CURSOR_API_KEY }}
        run: |
          agent -p "Analyze the CI failure logs and propose fixes for the identified issues."
```
