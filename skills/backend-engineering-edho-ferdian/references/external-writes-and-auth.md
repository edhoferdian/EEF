# External writes and credentials

Anything your code or an agent does to a system you do not own, or cannot
undo, is an external write: creating a ticket, posting a message, opening a PR
or issue, publishing a package, charging a card, editing a remote record.
This file covers the design rules for those calls and the credential handling
that goes with them.

## Gate external writes on intent

- An external write needs the user's intent to point at that write. A request
  to "fix the bug" does not authorize filing a ticket or posting to a channel;
  a standing habit ("we always file a ticket") does not either, unless the
  user granted it for this task.
- If the write is blocked or not authorized, do not work around it. Say what
  was not done and offer it: "ticket not filed, say the word and I will". Then
  finish the rest of the work.
- Prefer drafts over sends. Prepare the message or payload, show it, send on
  an explicit yes.
- Each write is its own approval. Permission for one issue is not permission
  for ten, and approval in one tool does not carry to another.

## Design rules for code that writes outward

- Idempotency key on every non-reversible call; a retry must not duplicate.
- Dry-run mode that builds and validates the request without sending it, used
  by default in non-production.
- Environment separation: development and staging point at the provider's
  sandbox or a capture endpoint, never production credentials.
- Record what was sent: destination, operation, provider response code and
  id. That answers "did it go out" without re-sending.
- Check the real response. Accepted is not delivered; a 200 is not proof of
  the effect you wanted.

## Credential capability, not credential value

Token type decides what an operation can do, and the mismatch is often
silent:

- A token can authenticate fine and still fail every real operation, because
  the service validates scopes the token type does not carry (for instance
  some package registries accept only classic-style tokens, while the same
  provider's fine-grained tokens work elsewhere). Do not generalize from one
  endpoint to another.
- Test capability by a safe operation (read, or a publish dry run), and
  inspect the scopes the service reports for the token, instead of printing
  the token.
- Use the least scope that passes: read-only for reads, write only on the
  repositories or projects involved, short expiry.

## Never print secrets

- Load secrets from the environment or a secret store; let the tool read the
  variable by name.
- Check presence with a test (`[ -n "$VAR" ]`), never by echoing.
- When commands touch tokens, pipe output through a pattern-based redactor
  (token prefixes, authorization headers, credentials embedded in URLs) so a
  value cannot reach a log even if a tool echoes it.
- If a secret is exposed, say so, stop, and have it rotated.

## Usage

**When it loads:** writing code or a workflow that posts, files, publishes,
charges or otherwise changes an outside system; debugging a token that
"authenticates but is denied".

**Example invocations**

- "Buat skrip yang otomatis bikin issue GitHub dari alert."
- "Publish ke registry gagal 403 padahal login berhasil, kenapa?"
- "Design the safe way for our agent to post to Slack."

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| target_system | required | named service | ask |
| reversibility | optional | reversible, hard-to-reverse, irreversible | hard-to-reverse |
| mode | optional | draft, dry-run, send | draft |
| env | optional | dev, staging, production | dev |

**Worked example.** An alert handler should open a GitHub issue. Design: the
handler builds the issue body and writes it to a review queue (draft mode);
a human or an explicit flag promotes it to send; the send carries a
dedupe key derived from the alert fingerprint so a retry updates the same
issue; the token is a fine-grained one limited to that repository with issue
write only, checked at startup by a read call; the response id and URL are
logged. In staging it points at a throwaway repository.
