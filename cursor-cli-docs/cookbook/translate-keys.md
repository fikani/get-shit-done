# Translate Keys with Cursor CLI

This page describes how to manage translation keys for internationalization using Cursor CLI.

## Workflow
1. Detect new or changed i18n keys in pull requests.
2. Fill missing translations without overwriting existing ones.

## Example Workflow (`translate-keys.yml`)

```yaml
name: Translate Keys
on:
  pull_request:
    types: [opened, synchronize]

jobs:
  translate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Install Cursor CLI
        run: curl https://cursor.com/install -fsS | bash
      - name: Propose i18n Updates
        env:
          CURSOR_API_KEY: ${{ secrets.CURSOR_API_KEY }}
        run: |
          agent -p "Identify missing translation keys and provide translations for the supported languages."
```
