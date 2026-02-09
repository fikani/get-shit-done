**Parameters**
**Global options**
Global options can be used with any command:

| Option | Description |
|---|---|
| `-v, --version` | Output the version number |
| `-a, --api-key <key>` | API key for authentication (can also use `CURSOR_API_KEY` env var) |
| `-p, --print` | Print responses to console (for scripts or non-interactive use). Has access to all tools, including write and bash. |
| `--output-format <format>` | Output format (only works with `--print`): `text`, `json`, or `stream-json` (default: `text`) |
| `--stream-partial-output` | Stream partial output as individual text deltas (only works with `--print` and `stream-json` format) |
| `-b, --background` | Start in background mode (open composer picker on launch) |
| `--fullscreen` | Enable fullscreen mode |
| `--resume [chatId]` | Resume a chat session |
| `-m, --model <model>` | Model to use |
| `--mode <mode>` | Set agent mode: `agent` (default), `plan`, or `ask` |
| `--list-models` | List all available models |
| `-f, --force` | Force allow commands unless explicitly denied |
| `-h, --help` | Display help for command |

**Commands**
| Command | Description | Usage |
|---|---|---|
| `login` | Authenticate with Cursor | `agent login` |
| `logout` | Sign out and clear stored authentication | `agent logout` |
| `status` | Check authentication status | `agent status` |
| `models` | List all available models | `agent models` |
| `mcp` | Manage MCP servers | `agent mcp` |
| `update|upgrade` | Update Cursor Agent to the latest version | `agent update` or `agent upgrade` |
| `ls` | Resume a chat session | `agent ls` |
| `resume` | Resume the latest chat session | `agent resume` |
| `help [command]` | Display help for command | `agent help [command]` |

When no command is specified, Cursor Agent starts in interactive chat mode by default.

**MCP**
Manage MCP servers configured for Cursor Agent.

| Subcommand | Description | Usage |
|---|---|---|
| `login <identifier>` | Authenticate with an MCP server configured in `.cursor/mcp.json` | `agent mcp login <identifier>` |
| `list` | List configured MCP servers and their status | `agent mcp list` |
| `list-tools <identifier>` | List available tools and their argument names for a specific MCP | `agent mcp list-tools <identifier>` |
| `enable <identifier>` | Enable an MCP server | `agent mcp enable <identifier>` |
| `disable <identifier>` | Disable an MCP server | `agent mcp disable <identifier>` |

All MCP commands support `-h, --help` for command-specific help.

**Arguments**
When starting in chat mode (default behavior), you can provide an initial prompt:
Arguments:
`prompt` — Initial prompt for the agent

**Getting help**
All commands support the global `-h, --help` option to display command-specific help.
