# PinMirror

Check a student robotics team's connector sketch against a six-position drawing, even if the two views face opposite directions.

Open index.html directly in Chrome. The app works offline without dependencies, keys or a build. Or serve this directory with `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/.

1. The sample was sketched from the rear. Select Rear. The four apparent differences disappear.
2. Select Two crossed labels, then Rear. Click wire 2 on the sketch. The table traces it from A1 on paper to A3 in front coordinates. The drawing calls for A2.
3. Select Hidden reversal. Both strings are identical. Selecting Front conflicts with the recorded example view. Select Rear to reveal the four differences. Download the text comparison.
4. To try your own pair, enter two permutations of 123456. Changing an input clears the selected view. Use the view from the sketch's documentation. The software cannot determine whether your entry is correct.

## What can you tell before confirming the face?

Choose **Two crossed labels**, keep **Not sure**, and select wire 2. The sketch puts it in A1. That maps to A1 from the front or A3 from the rear. Neither is the expected A2. Wire 1 in the same sketch depends on the face, while wire 5 agrees in both. A different face cannot explain every discrepancy. Check the original notes before choosing a face. A set of individually possible labels does not imply a single consistent view, so the report remains locked until the view is confirmed.

The screenshots and recorded walkthrough predate this extra trace. No new hardware claims are made.

## Reproduction

Run `node check.js` with Node 18+ for the model check. The reference synthesizes a rear view by splitting the six-character string into rows and reversing each. The app instead maps each output slot to a source index. Across all 720 permutations and two views for drawing 123456, a raw equality check falsely rejected one correct sketch and accepted one reversed arrangement. With accurate view metadata, the app reproduced every original arrangement. Drawing 612435 is a separate check. This is an exhaustive test of the stated model, not field reliability.

Optional UI check with Python 3.9+, Playwright and installed Chrome: `python3 -B browser_check.py`. This runs offline after installation. Allow about ten seconds. The checks cover 320, 390, 1024 and 1360 pixel widths, label tracing, comparison export, invalid entries, reset and view conflicts.

## Partial sketches

Open [the paper exercise](missing.html) and choose **Try two goals**. In `??3?64`, asking for A2 leaves at most two possible totals. Asking the face leaves at most two uncertain front positions. Choose **A2 = 1** to fix the total at five while A3 and B1 are still unresolved. Undo and choose **Front** to see the converse.

Run `node missing.test.cjs` for count decisions and `node positions.test.cjs` for the position comparisons. Each uses all 720 complete sketches and masks subsets of the six digits. Among 2,400 sketches with three blanks and an unknown face, 96 have no single question optimal for both objectives. The exercise measures ambiguity in fictional drawings. It does not measure a team's performance.

## Boundaries and credits

Only the same fictional connector with a top key in both views is supported. The model assumes two rows of three uniquely numbered wires, no rotation and no missing contacts. No physical or electrical testing is performed. Nobody has validated this with a robot team.

TE Connectivity's [catalog](https://www.te.com/content/dam/te-com/documents/appliances/global/circular-plastic-connectors-catalog.pdf#page=75) illustrates the importance of specifying the viewing face on different hardware. [CableEye](https://www.camiresearch.com/cable-testers/cable-continuity-tester.html) illustrates hardware-based cable testing. No vendor drawings, data or code were used. OpenAI Codex generated the idea, implementation, fictional fixtures, tests, documentation and demonstration. Chrome, Playwright and PyAV were used in verification and demo production. The app uses plain HTML, CSS and JavaScript.
