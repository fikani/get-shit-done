# Code Review with Cursor CLI

This tutorial demonstrates setting up code review using Cursor CLI in GitHub Actions. The workflow analyzes pull requests, identifies issues, and posts feedback as comments.

**Note:** Bugbot is generally recommended for managed automated code review, but this CLI approach is useful for customization.

## Example Workflow (`cursor-code-review.yml`)

```yaml
name: Cursor Code Review
on:
  pull_request:
    types: [opened, synchronize]

jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Install Cursor CLI
        run: curl https://cursor.com/install -fsS | bash
      - name: Run Review
        env:
          CURSOR_API_KEY: ${{ secrets.CURSOR_API_KEY }}
        run: |
          agent -p "Review the changes in this PR and provide feedback on security, performance, and code quality."
```

## Configuration

### Authentication
Configure authentication by setting the `CURSOR_API_KEY` secret in your GitHub repository.

### Agent Permissions
You can configure agent permissions via `.cursor/cli.json`.

## Prompting
Use a detailed prompt to guide the agent's review process.
