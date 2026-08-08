# App cards

The **policy** half of each project's app card. One JSON per project, named by slug.

Everything here is a human decision: which shipping gates are cleared, which credentials
exist, how the surfaces diverge, what is still owed and who can clear it. The **derived**
half — counts, ladder tallies, guard verdicts, git state — is read out of the repo at build
time by `tools/build-app-card.py` and is deliberately not stored here. Same rule as the rest
of the repo: a fact that lives in two files will drift.

```bash
python3 tools/build-app-card.py            # -> dist/LoL-App-Card.html + .json
python3 tools/build-app-card.py <slug>
```

## Credentials are never stored here

These files record that a secret **exists** and **where to go get it**. They do not record
what it is. The builder refuses to run if a value in a value-bearing field looks like a
base64 certificate, a private key, an app-specific password, or an email address — because
the tempting thing to do with a field called `team_id` is to put the team ID in it.

If you want real values on your own copy of the card, put them in `local.json`:

```json
{
  "identity": {
    "entries": [
      { "key": "team_id", "state": "held" },
      { "key": "program_membership", "state": "held" }
    ]
  }
}
```

`local.json` is gitignored. `--reveal` merges it, per credential, into a copy written
**outside** the repo — the committed card is always the redacted one, and the composed
`.json` snapshot is not written at all under `--reveal`.

## States

| Field | Values |
|---|---|
| `shipping[].state` | `done` · `blocked` · `todo` · `unverified` |
| `shipping[].owner` | `repo` (can be done from inside) · `you` (cannot) |
| `identity.entries[].state` | `held` · `missing` · `not-enrolled` |
| `parity.features[].cells` | `yes` · `partial` · `no` · `n-a`, positional against `parity.surfaces` |
| `outstanding[].owner` | `you` · `either` |

`owner` is the field that earns its keep. It is the difference between work that is merely
unfinished and work that is waiting on something only you can supply — a paid Apple
membership, a decision, a machine that can push a tag.

## Adding a project

Copy `legend-of-litiguh.json`, change the slug and the policy, build with the new slug. The
derived half omits what it cannot find, so a project with no screenplay just has no
screenplay row.
