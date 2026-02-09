**GitHub Actions**
Cursor CLI can be integrated into GitHub Actions and other CI/CD systems for automating development tasks.

**Basic setup**
```yaml
jobs:
  cursor-agent:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Install Cursor CLI
        run: curl https://cursor.com/install -fsS | bash
      - name: Run Cursor Agent
        run: agent -p "your prompt here"
        env:
          CURSOR_API_KEY: ${{ secrets.CURSOR_API_KEY }}
```

**Autonomy levels**
**Full autonomy**
The agent handles git operations, commits, pushes, and PR comments:
```bash
agent -p "refactor the auth module and create a pull request"
```
**Restricted autonomy**
The agent only modifies files, with critical operations handled by separate workflow steps:
```bash
agent -p "refactor the auth module" --force
git add .
git commit -m "Refactor auth module"
git push
```

**Permissions**
Permission-based restrictions can be configured in `cli-config.json` to enforce limitations at the CLI level, preventing the agent from performing unauthorized actions.
