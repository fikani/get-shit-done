**Using Headless CLI**
The Headless CLI allows using Cursor CLI in scripts and automation workflows for code analysis, generation, and refactoring. It uses `print mode` (`-p`, `--print`) for non-interactive scripting. The `--force` flag can be combined with `--print` to allow direct file modifications without confirmation.

**Examples**
**Searching the codebase**
```bash
agent -p "find all instances where the 'user' object is accessed without a null check"
```
**Automated code review**
```bash
agent -p "review these changes for security issues" --output-format text
```
**Real-time progress tracking**
Use `--stream-partial-output` with `--output-format stream-json` for real-time progress tracking in scripts.

**Working with images**
You can include images in your prompts by providing the file path:
```bash
agent -p "describe this image: path/to/image.png"
```
