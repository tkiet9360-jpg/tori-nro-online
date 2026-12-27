# Original TORI server resources

The recovered Java source reads image and map resources from the local filesystem. The inspected resource archive contains a top-level `res/` directory, so extract it into `java-server/` to produce `java-server/res/`:

```text
java-server/
  res/
    imageCollision/
    x1/
      bg/
      bgItem/
      effect/
      ImgSources/
      ImgByName/
      mob/
      icon/
    x2/
      ...
    x3/
      ...
    x4/
      ...
```

The archive inspection verified that x1-x4 each contain `bg/`, `bgItem/`, `effect/`, `ImgSources/`, `ImgByName/`, `mob/`, and `icon/`. The archive also contains `img/` in x2-x4 (nine PNGs each), but not x1. The inspected Java source does not contain a loader for a separate `res/xN/img/` folder, so do not create or populate one artificially.

Verified Java loader paths include:

- `res/imageCollision/`
- `res/x1` through `res/x4`
- `res/xN/ImgSources/` and `res/xN/ImgByName/`
- `res/xN/icon/`, `res/xN/bgItem/`, `res/xN/effect/`, and `res/xN/mob/`

Preserve filenames, directory names, capitalization, and duplicate files exactly. Some loaders assume their directories exist and contain files.

The archive has been inventoried: 54,498 PNGs were decoded successfully, and the ZIP integrity check passed. See `RESOURCE_ARCHIVE_INSPECTION.md` for per-folder counts, duplicate analysis, and collision-image coverage. This validates the archive contents, not runtime loading.

Do not commit an incomplete resource set or mark the server runnable until the assets are installed in the runtime filesystem, the eight MySQL schemas are verified, and a real server startup test succeeds.

The resource archive is separate from the Java source, SQL dumps, and browser client. Its presence does not establish that a complete browser client exists.
