# The "HELL YEA!" pictures

These scripts draw the two pictures behind "HELL YEA!" (SPEC.md 4.5): the fire and the diamond
plate. They are tools, not part of the app, and add nothing to `package.json`.

| Script | What it does |
|---|---|
| `simulate.py` | Simulates rising fire and saves the heat of each frame |
| `colors.py` | Turns heat into color and opacity (used by `sheet.py`) |
| `sheet.py` | Draws two simulations into `fire.webp`, a grid of 64 frames |
| `plate.py` | Draws the diamond plate tile: `diamondPlate.png`, `@2x` and `@3x` |

## What they need

Python 3.13 and these packages (the versions the shipped pictures were made with):

```
python3 -m pip install numpy==2.5.3 scipy==1.18.1 pillow==13.0.0
```

## How to run them

From the repository root:

```
ART=scripts/hell-yea-art
OUT=$(mktemp -d)
python3 -B $ART/simulate.py 1 $OUT/front.npy
python3 -B $ART/simulate.py 2 $OUT/back.npy
python3 -B $ART/sheet.py $OUT/front.npy $OUT/back.npy $OUT/fire.webp
python3 -B $ART/plate.py $OUT
cp $OUT/fire.webp $OUT/diamondPlate*.png src/features/prs/
```

It takes about two minutes. The `.npy` files are about 50 MB each: don't commit them.

With the versions above, on Linux, all four pictures are byte for byte the ones the app ships.
Other versions or another processor may give files that differ slightly, so look at the result
before you commit it.

## Changing the pictures

- A different fire: change the two seeds, or the numbers in `simulate.py`
- Different fire colors: `colors.py`
- A different plate: `plate.py`. The tile is 72 pt square and has to repeat without a seam
- If you change the sheet's grid, frame size or loop point in `sheet.py`, change
  `src/features/prs/flames.ts` to match
