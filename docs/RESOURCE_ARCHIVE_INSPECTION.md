# TORI resource archive inspection

Last checked: 2026-12-27

## Confirmed: imageCollision.zip

Dropbox extracted the archive's filename listing successfully.

- Archive: `imageCollision.zip`
- Listed PNG files: 161
- Files use the `imageCollision/<map-id>.png` naming pattern for numeric map IDs.
- One extra file, `imageCollision/Untitled-1.png`, is present.

The original Java loader in `java-server/src/dragon/t/MapTemplate.java` reads files from `res/imageCollision/`, removes the file extension, parses the remaining name as an integer, and assigns the decoded image to `MapTemplate.arrMapTemplate[mapId].imageCollision`. Consequently, numeric PNG filenames are used as per-map collision pixel images. The non-numeric `Untitled-1.png` is silently skipped by the current loader.

This confirms the archive's role and filename convention, but does not verify the actual pixel contents, image dimensions, or whether every map ID required by the database has a matching image.

## Not yet inspected: x1.zip through x4.zip

Dropbox's text extraction rejected these ZIPs because each exceeds its 5 MB extraction limit. The folder names and approximate file counts previously reported by the user are useful clues, but they are not a verified archive inventory.

The Java source expects the following directory layout under `java-server/res/`:

- `x1/`, `x2/`, `x3/`, `x4/`
- Each set must contain `bg/`, `bgItem/`, `effect/`, `img/`, `ImgSources/`, `mob/`, `ImgByName/`, and `icon/`.

## Next verification steps

1. Obtain a reliable listing of the contents of x1.zip through x4.zip, including exact filenames and nested paths.
2. Confirm the ZIPs extract directly into `java-server/res/x1` through `java-server/res/x4` without an extra nested folder level.
3. Check numeric collision PNG coverage against the map IDs in the database.
4. Only then install the assets and run the Java server startup test.

Do not mark the server as runnable until the resource files and all eight MySQL schemas have both been installed and verified.
