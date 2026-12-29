# Hearsay

**Everyone was there. Nobody agrees.**

Hearsay is an agent that settles family arguments about what really happened. Each person records their side of a story on their own. Hearsay finds where the stories split, plays those moments back to back in everyone's own voice, and asks one person a follow-up question that could clear it up.

**[Try the live demo](https://hearsay-capby.sprites.app)**. No sign-up needed.

Built for [Fly.io Hack-mas 2026](https://fly.io/hackmas/).

![The Hearsay home page](docs/home.png)

## Try it in two minutes

| Path | What you do | Time |
| --- | --- | --- |
| [Sample story](https://hearsay-capby.sprites.app/sample) | Hear Mom, Dad and Uncle Mike disagree about one beach trip, then hear Mike's answer to the follow-up. | 1 min |
| [Memory game](https://hearsay-capby.sprites.app/join) | Study a Christmas scene for 15 seconds and describe it out loud. Hearsay compares you live with two other guests. | 2 min |
| [Your own story](https://hearsay-capby.sprites.app/new) | Invite 2 to 5 people with private links, or record and upload their audio yourself. | 5 min |

In the memory game, try getting one detail wrong on purpose. Then change your mind when Hearsay asks you about it.

## What the agent does

Every family has a story that gets retold each Christmas, and every retelling is a little different. Hearsay acts as the neutral host at the table.

1. **Listens.** It collects each version separately, so nobody hears the others first.
2. **Compares.** It groups what people said into topics and marks where they agree or clash.
3. **Checks itself.** Plain code confirms that every quote exists in the transcript before anyone sees it.
4. **Plays it back.** It cuts the real clips into one highlight reel, introduced by a spoken host.
5. **Investigates.** It picks the disagreement most worth pursuing and the person best placed to settle it.
6. **Updates.** When that person answers, it weighs the reply, moves them to another side if they changed their mind, recuts the reel and decides whether to ask someone else.

![The side-by-side board for the sample story](docs/sample.png)

## How it works

```mermaid
flowchart LR
  A[Recordings] --> B[ffmpeg]
  B --> C[Deepgram Nova-3]
  C --> D[Gemini proposes topics and quotes]
  D --> E{Code verifies quotes}
  E --> F[Deepgram Aura-2 host voice]
  F --> G[ffmpeg highlight reel]
  E --> H[Follow-up question]
  H --> I[Answer]
  I --> B
```

- **Transcription.** Deepgram Nova-3 returns a timestamp for every word, which is what lets Hearsay play an exact phrase.
- **Analysis.** Gemini returns topics, claims, sides and candidate questions as JSON, validated with Zod.
- **Reel.** ffmpeg joins the host's lines and the clips into a single mp3, so playback is reliable on phones. The interface follows along using the stored segment times.
- **Jobs.** Comparisons run in the background on the Sprite while the page polls for progress.

## The model proposes, the code decides

| Check | Rule |
| --- | --- |
| Quotes | A quote must match the transcript. The text shown and the audio played always come from the transcript itself. Unmatched quotes are dropped and counted. |
| Disagreements | A topic is only disputed if at least two people and two sides survive the quote check. |
| Follow-ups | One question is open at a time, chosen from verified disagreements. A family story gets up to three. |
| Changed minds | Someone only switches sides if the reply points to a real side and its quote checks out. With several sides to choose from, the reply has to mention that side. |
| Settlement | A topic is settled only when everyone left on it is on the same side. |

## Why it runs on a Sprite

- **Real audio work.** Hearsay needs ffmpeg, local files and background jobs that outlive a request. A Sprite gives it a normal Linux machine for all three.
- **Persistent disk.** The SQLite database and the recordings stay on the Sprite between visits.
- **Sleep and wake.** The Sprite sleeps when nobody is using it. Jobs call `sprite-env keep-awake` so a comparison finishes even if the visitor closes the tab.
- **Scheduled cleanup.** A Sprites automation deletes expired stories and their audio every six hours.
- **Spend limit.** A monthly cap is set on the Sprite.

### Connectors

| Connector | Used for |
| --- | --- |
| Deepgram | Nova-3 speech to text with word timings, and Aura-2 voices for the host and demo characters |
| Google Gemini | Finding disagreements, writing follow-up questions and weighing answers |

The app discovers its connectors at startup through `sprite.internal`. No API keys are stored on the Sprite or in this repository. If a Gemini model is busy or out of quota, Hearsay moves on to the next one in its list.

## Privacy and limits

- There are no accounts. Each story is controlled by an unguessable link.
- Invite links show only that person's own recording and questions until the comparison is done. Share links are read-only.
- Stories and audio expire after 24 hours, and the host can delete them sooner.
- Recordings are limited to 2 minutes and 15 MB.
- The sample story is precomputed, so it works even when those caps are reached.
- Audio is processed by Deepgram and text by Google Gemini. On Gemini's free tier, Google may use that text to improve its products.

## Known limitations

- A verified quote proves the words were said. Whether two quotes really conflict is still the model's judgment, and so are the summaries and the host's lines.
- Jokes and sarcasm can be taken literally.
- Transcription is set to English.
- The model writes the first follow-up. Later ones, and the first one if none of the model's suggestions pass the checks, use a template built from a verified quote.
- The demo characters are fictional and voiced by Deepgram. Their transcripts use the original script laid over Deepgram's timings, and Uncle Mike's reply was written by hand.

## Run your own

You need [flyctl](https://fly.io/docs/flyctl/install/) with Sprites 2 support, plus Deepgram and Gemini API keys.

```bash
git clone <repository URL> hearsay && cd hearsay

fly sprites create hearsay --skip-console
```

In the Fly.io dashboard, open **Sprites → Connectors** and add **Deepgram** and **Google Gemini** connectors that allow this Sprite. Then deploy:

```bash
bash scripts/deploy.sh
fly sprites config update hearsay --url-auth public
```

The script uploads the source, installs ffmpeg, builds the app on the Sprite, registers the web service and schedules cleanup. Set `SPRITE` and `ORG` to target a different Sprite. To change the Gemini model order, edit the list in `src/lib/gemini.ts`. For link previews on your own copy, change the default URL in `src/app/layout.tsx`.

To work on the interface locally, use Node 24:

```bash
npm install
npm run dev
```

The sample story works locally. Live comparisons need the connectors, so run those on a Sprite.

To regenerate the demo content, run this on the Sprite and copy `fixtures/` and `public/fixtures/` back:

```bash
DATA_DIR=/tmp/hearsay-fixtures npx tsx scripts/build-fixtures.ts
```


