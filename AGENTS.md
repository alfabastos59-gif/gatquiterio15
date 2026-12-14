<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Avatar media
- Keep voice recognition user-tap initiated and single-turn, accepting direct questions without a wake word; retain interim words in the browser-safe VoiceTurn helper until final result, recognition end, or a transcript pause, and cancel it on response, disable, visibility loss, and failure before restarting after echo cooldown to prevent lost questions and speaker feedback.
- Render the avatar from an RGB/alpha-packed video through a browser canvas, with a transparent poster fallback; this preserves transparency across mobile browsers without relying on alpha-video codec support.
- Stream Fish Audio by pointing the `<audio>` element at `GET /api/tts?text=` (latency "low", 64 kbps) and drive lip sync from the live `AnalyserNode` bands, not a pre-decoded clip; waiting for the whole clip added seconds before the cat spoke. Browser speech uses its playback callbacks and an approximate cadence because it exposes no audio samples.

## Assistant knowledge
- Finalize every successful assistant reply with one rotating school-care tip from the browser-safe school-advice module, after bounding the answer and before display/TTS; deterministic finalization covers social, AI and fallback replies without relying on inference.
- Import library backups through an explicit public-field allowlist into the shared catalog, excluding student, individual-loan, administrator and audit records; include the backup timestamp in assistant context because availability is a snapshot, not a live connection.
- Keep web-search planning and source DTOs browser-safe, and external fetches in a server-only helper using the Exa connector; preserve local school knowledge priority and never fabricate current facts when search fails.
- Resolve social greetings locally before inference; search only explicit external requests or current facts, never read raw search snippets on inference failure, and bound generated speech through the browser-safe conversation helper to avoid unrelated monologues.
- Keep institutional project facts in a browser-safe structured module shared by AI context and local fallback; this preserves attribution and purpose even when AI is unavailable.
- Keep Mission rules in a browser-safe structured knowledge module and include its generated context in every assistant request, so numeric rules are testable and follow-up questions retain the same source of truth.
- Fall back to a deterministic local responder backed by the library catalog and Mission rules when the AI gateway fails, so visitors still get accurate book, loan, and Mission answers instead of generic error messages.
- Keep historical biographies in browser-safe, source-referenced knowledge modules shared by AI context and local fallback, so historical answers and follow-ups remain consistent when the gateway is unavailable.

## Conversation reliability
- Classify browser speech-recognition errors in a browser-safe helper; stop automatic retries on service/device/permission failures and preserve retries for silence or deliberate aborts, so failures are visible without repeated permission attempts.
- Use browser-safe voice guards for cooldown, recent speech and duplicate recognition, and structured assistant results for recovery; this prevents feedback loops and preserves a failed question without replaying speech.
- Animate avatar gaze, nods and expressions with motion transforms on wrapper layers (pointer-driven springs, speech energy from the live mouth shape, per-state loops); the video itself has fixed footage, so transforms are the only distortion-free way to react.
