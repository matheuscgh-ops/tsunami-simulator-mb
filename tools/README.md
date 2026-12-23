# Tools

`bike-view.c` draws the rider's view of the bicycle (`src/data/bike-view.webp`). Only needed to change the picture:

    gcc -O3 -march=native -ffast-math -fopenmp tools/bike-view.c -lm -o /tmp/bv
    /tmp/bv /tmp/bv.raw 1 3
    python3 -c "import numpy as np; from PIL import Image; Image.fromarray(np.fromfile('/tmp/bv.raw', np.uint8).reshape(1300, 1900, 4)).save('src/data/bike-view.webp', quality=80, alpha_quality=80, method=6)"
