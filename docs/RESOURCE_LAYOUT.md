# Original TORI server resources

The recovered Java source reads image and map resources from the local filesystem. The archive `res.zip` must be extracted into `java-server/res/` so the final layout resembles:

```text
java-server/
  res/
    imageCollision/
    x1/
      ImgSources/
      ImgByName/
      icon/
      bgItem/
      effect/
      mob/
    x2/
      ImgSources/
      ImgByName/
      icon/
      bgItem/
      effect/
      mob/
    x3/
      ...
    x4/
      ...
```

Verified paths in source include:

- `res/x1` through `res/x4`
- `ImgSources` and `ImgByName`
- `icon`, `bgItem`, `effect`, and `mob`
- `res/imageCollision/`

The server loads these folders directly at startup. Several loaders assume that each directory exists and contains files; missing folders can cause startup failures. Preserve filenames and folder names exactly, including capitalization.

The 312 MB resource archive has not yet been inspected internally, so this is a source-derived target layout, not confirmation that every required file is present in the archive. Do not commit a partial or incomplete resource set as if it were ready.

The resource archive is separate from the Java source, SQL dumps, and browser client. The recovered source currently proves that this is the server-side asset layout; it does not establish that a browser client is included.
