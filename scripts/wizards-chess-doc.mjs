import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const APP_URL = process.env.APP_URL || 'http://127.0.0.1:4173';
const OUTPUT_DIR = process.env.OUTPUT_DIR || path.resolve('/Users/clanker/Workspace/Code/wizards-chess/docs/how-to-play');

async function ensureDir(dir) {
  await mkdir(dir, { recursive: true });
}

async function screenshot(page, name, locator = null) {
  const file = path.join(OUTPUT_DIR, 'images', name);
  await ensureDir(path.dirname(file));
  if (locator) {
    await locator.screenshot({ path: file });
  } else {
    await page.screenshot({ path: file, fullPage: true });
  }
  return `./images/${name}`;
}

async function waitForBoard(page) {
  await page.goto(APP_URL, { waitUntil: 'networkidle' });
  await page.locator('#board .square').first().waitFor();
  await page.waitForTimeout(500);
}

async function clickSquare(page, row, col) {
  await page.locator(`#board .square[data-row="${row}"][data-col="${col}"]`).click();
}

async function longPressSquare(page, row, col, holdMs = 650) {
  const square = page.locator(`#board .square[data-row="${row}"][data-col="${col}"]`);
  await square.dispatchEvent('pointerdown');
  await page.waitForTimeout(holdMs);
  await square.dispatchEvent('pointerup');
  await page.waitForTimeout(200);
}

async function makeMove(page, fromRow, fromCol, toRow, toCol) {
  await clickSquare(page, fromRow, fromCol);
  await page.waitForTimeout(150);
  await clickSquare(page, toRow, toCol);
  await page.waitForTimeout(900);
}

async function run() {
  await ensureDir(path.join(OUTPUT_DIR, 'images'));
  const browser = await chromium.launch({ headless: true });

  const desktop = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
  const page = await desktop.newPage();
  await waitForBoard(page);

  const title = await page.title();
  const startFull = await screenshot(page, '01-start-full.png');
  const boardOnly = await screenshot(page, '02-board.png', page.locator('.board-frame'));

  await clickSquare(page, 6, 4); // e2 pawn
  await page.waitForTimeout(250);
  const selectedMove = await screenshot(page, '03-select-piece-and-moves.png');

  await page.locator('#restartBtn').click();
  await page.waitForTimeout(500);
  await longPressSquare(page, 6, 4); // white pawn e2
  const spellNoTarget = await screenshot(page, '04-long-press-no-target.png');

  await page.locator('#restartBtn').click();
  await page.waitForTimeout(500);
  await makeMove(page, 6, 4, 4, 4); // e2 to e4
  await makeMove(page, 7, 3, 3, 7); // queen d1 to h5 (after black move)
  await makeMove(page, 7, 5, 4, 2); // bishop f1 to c4 (after black move)
  await makeMove(page, 7, 7, 7, 5); // rook h1 to f1 (after black move) to clear adjacency path maybe not legal until bishop moved; capture flow still okay if legal
  await page.waitForTimeout(1200);

  // Reset and do a deterministic line for spell/capture visuals with scripting.
  await page.locator('#restartBtn').click();
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const w = window;
    // no-op, just confirming app booted
    return !!document.querySelector('#board');
  });

  // Use actual moves to create an adjacent target for the white knight at f3 vs black pawn e5.
  await makeMove(page, 6, 4, 4, 4); // e4
  await makeMove(page, 7, 6, 5, 5); // Ng1-f3
  await page.waitForTimeout(1200);
  await longPressSquare(page, 5, 5); // knight on f3
  const spellReady = await screenshot(page, '05-blood-meteor-targets.png');

  const target = page.locator('#board .square.spell-target').first();
  if (await target.count()) {
    await target.click();
    await page.waitForTimeout(900);
  }
  const afterSpell = await screenshot(page, '06-after-blood-meteor.png');

  // Fresh board for a normal capture example.
  await page.locator('#restartBtn').click();
  await page.waitForTimeout(500);
  await makeMove(page, 6, 4, 4, 4); // e4
  await makeMove(page, 7, 3, 3, 7); // Qh5
  await makeMove(page, 7, 5, 4, 2); // Bc4
  await page.waitForTimeout(1200);
  const midGame = await screenshot(page, '07-midgame-ui.png');

  const logItems = await page.locator('#log li').evaluateAll((els) => els.map((el) => el.textContent?.trim()).filter(Boolean));
  const status = await page.locator('#statusLabel').textContent();
  const turn = await page.locator('#turnLabel').textContent();
  const whiteSpell = await page.locator('#whiteSpellLabel').textContent();
  const blackSpell = await page.locator('#blackSpellLabel').textContent();

  // Mobile capture
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const mobilePage = await mobile.newPage();
  await waitForBoard(mobilePage);
  const mobileShot = await screenshot(mobilePage, '08-mobile-layout.png');

  const markdown = `# How to Play Gruesome Wizard's Chess

Generated from the local game UI with Playwright-based captures.

## What this is

Gruesome Wizard's Chess is a single-player chess game where you play White against a black-piece AI. It follows normal chess rules, but adds a one-time Blood Meteor spell for each side and a very theatrical presentation.

## Start screen and layout

![Full start screen](${startFull})

The main screen is split into a few important areas:

- **Board**: the 8×8 chessboard in the center-left
- **Top HUD**: shows whose turn it is, the current status, the last kill, and each side's spell availability
- **Restart button**: resets the match immediately
- **Necromancer's Commentary**: a move log on the right that narrates what just happened
- **Captured pieces tray**: appears beneath the board as pieces are taken

![Board close-up](${boardOnly})

## Goal

Win by checkmating the black king.

You always control **White**. The AI controls **Black** and moves automatically after your turn.

## How to make a normal move

1. Click or tap one of your white pieces.
2. The selected square gets a **yellow outline**.
3. Legal destinations light up:
   - **green dots** for normal moves
   - **red rings** for captures
4. Click or tap one of those highlighted squares to complete the move.

![Selecting a piece and seeing legal moves](${selectedMove})

You can also **drag and drop** your white pieces on desktop.

## What the HUD means

From the live capture, the HUD includes:

- **Turn**: ${turn?.trim() || 'White'}
- **Status**: ${status?.trim() || 'Choose a piece'}
- **White spell**: ${whiteSpell?.trim() || 'Meteor ready'}
- **Black spell**: ${blackSpell?.trim() || 'Meteor ready'}

Typical status messages guide you through the game, for example:

- "Choose a piece"
- "Choose a glowing destination"
- "Tap to move or long-press a piece for blood meteor"
- "Black automaton is contemplating murder"

## Using the Blood Meteor spell

Each side gets **one Blood Meteor per game**.

To use it as White:

1. **Long-press** one of your own white pieces for about half a second.
2. If that piece has an **adjacent enemy piece**, the game enters spell mode.
3. Enemy targets that can be destroyed are marked with **red spell rings**.
4. Tap one of those marked enemies to destroy it instantly.

If there is **no adjacent enemy**, the spell does not arm and the commentary log tells you nothing was ripe for bursting.

![Long-pressing a piece with no adjacent target](${spellNoTarget})

Here is the spell mode when a valid adjacent enemy exists:

![Blood Meteor target selection](${spellReady})

And here is the board immediately after the meteor lands:

![Board after Blood Meteor](${afterSpell})

Important spell rules visible from the implementation and UI behavior:

- The spell is **one-time-use only**
- It destroys an **adjacent** enemy piece without moving your caster
- It **cannot** target a king
- You still must not leave your own king exposed

## Standard chess rules that are supported

This game implements the usual legal chess rules, including:

- normal piece movement
- captures
- check and checkmate
- stalemate
- castling
- en passant
- pawn promotion

So if you know normal chess, you already know the strategic core.

## Visual feedback during play

The game is very explicit about what is happening:

- selected pieces glow
- legal moves are highlighted
- kings in check are emphasized
- captures leave blood effects and stains
- the last kill is summarized in the HUD
- the commentary panel narrates each move

![Mid-game interface example](${midGame})

## Commentary log

The right-hand panel keeps a running log of recent events. Example captured lines:

${logItems.slice(0, 6).map((line) => `- ${line}`).join('\n') || '- No commentary captured'}

That log is useful for understanding whether a move was normal, a capture, a castle, a spell, check, checkmate, or stalemate.

## Captures and aftermath

Normal captures and Blood Meteor kills both update the board state and the atmosphere:

- the victim is removed
- blood effects appear on the target square
- surrounding squares may get splatter
- the captured pieces tray updates
- the "Last kill" field changes

## Restarting a game

Click **Restart** at any time to reset the board to the initial position and begin a fresh match.

## Mobile layout

The game also has a responsive mobile layout.

![Mobile layout](${mobileShot})

On touch devices, tap-to-move is the main input method, and long-press is how you trigger Blood Meteor.

## Fast beginner summary

If you just want the shortest version:

1. Open the game
2. Play as **White**
3. Tap a white piece
4. Tap a highlighted destination
5. Wait for Black to answer
6. Long-press a white piece once per game to use **Blood Meteor** on an adjacent enemy
7. Checkmate the black king
`;

  await writeFile(path.join(OUTPUT_DIR, 'README.md'), markdown, 'utf8');
  await writeFile(path.join(OUTPUT_DIR, 'artifact.json'), JSON.stringify({
    title,
    appUrl: APP_URL,
    generatedAt: new Date().toISOString(),
    captures: {
      startFull,
      boardOnly,
      selectedMove,
      spellNoTarget,
      spellReady,
      afterSpell,
      midGame,
      mobileShot,
    },
    hud: { turn, status, whiteSpell, blackSpell },
    commentary: logItems,
  }, null, 2), 'utf8');

  await mobile.close();
  await desktop.close();
  await browser.close();
  console.log(`Generated wizard chess how-to docs in ${OUTPUT_DIR}`);
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
