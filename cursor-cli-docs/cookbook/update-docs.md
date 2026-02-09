# Update Docs with Cursor CLI

This page explains how to update documentation using Cursor CLI in GitHub Actions.

## Approaches

### 1. Full Agent Autonomy
The agent handles the entire process, including identifying documentation gaps and making updates.

### 2. Deterministic Workflow
Agent-only file modifications where the workflow steps are more strictly defined.

## Example Workflow (`update-docs.yml`)

```yaml
name: Update Docs
on:
  pull_request:
    branches: [main]

jobs:
  update:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Install Cursor CLI
        run: curl https://cursor.com/install -fsS | bash
      - name: Update Documentation
        env:
          CURSOR_API_KEY: ${{ secrets.CURSOR_API_KEY }}
        run: |
          agent -p "Scan the codebase for recent changes and update the relevant documentation files."
```
