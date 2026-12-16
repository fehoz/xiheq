# xiheq

xiheq is a small TypeScript tool for port report on environment files: it reads input, reports what it finds, and exits with a clear status code.

xiheq: compact env utility for port report (typescript)


## Documentation

- [Usage guide](./USAGE.md): commands, flags and exit codes
- [Design notes](./DESIGN.md): scope and the decisions behind the output format
- [FAQ](./FAQ.md): common questions about port report
- [Changelog](./CHANGELOG.md): what changed in each release
- [Examples](./EXAMPLES.md): sample inputs and the reports they produce
- [Releases](https://github.com/fehoz/xiheq/releases) and [wiki](https://github.com/fehoz/xiheq/wiki)

## Why

Most projects meet this problem only at the edges, which is why it is easy to get wrong: duplicate keys silently override earlier ones, and variable expansion like ${VAR} is loader-specific.

## Usage

```sh
npx xiheq input.env
```

Or from code:

```ts
import { run } from "./index";

const status = run(["--fix", "data.env"]);
console.log(status);
```

Exit status is 0 when every variable passes, 1 when something needs attention, 2 on bad input.

## Edge cases it handles

- Secrets end up in .env files that get committed.
- Export prefixes are accepted by some loaders and not others.
- Multi-line values need quotes and are often mishandled.

## Install

```sh
npm install github:fehoz/xiheq
```

No runtime dependencies. Tested with Node 20+.

## Options

| Flag | What it does |
|---|---|
| `--strict` | fail on the first problem instead of collecting all of them |
| `--stdin` | read from standard input instead of a file |
| `--quiet` | print nothing, only set the exit code |
| `--fix` | write a corrected copy next to the input |

## Limitations

It favours predictable behaviour over speed on pathological inputs.

## Contributing

Please include the exact input that misbehaves; edge cases are the whole point of this tool.

## Background

Duplicate keys silently override earlier ones. Variable expansion like ${VAR} is loader-specific. Secrets end up in .env files that get committed. Export prefixes are accepted by some loaders and not others. Multi-line values need quotes and are often mishandled. .env files have no single standard for quoting or escaping.

## Example report

```
xiheq: variable 1: ok - duplicate keys silently override earlier ones
xiheq: variable 2: warn - variable expansion like ${VAR} is loader-specific
xiheq: variable 3: fix - secrets end up in .env files that get committed
xiheq: variable 4: fix - export prefixes are accepted by some loaders and not others
xiheq: variable 5: ok - multi-line values need quotes and are often mishandled
xiheq: variable 6: fix - .env files have no single standard for quoting or escaping
```

## Testing

The test suite feeds each edge case above through the index.ts entry point and compares the report byte for byte with a stored expectation. Add a fixture and an expected report for every bug you fix.

## Design choices

The parser never guesses silently; it reports ambiguity. There is no configuration file, only flags. Findings are sorted so output is stable.

## Changelog

- 0.1.0: first release.
