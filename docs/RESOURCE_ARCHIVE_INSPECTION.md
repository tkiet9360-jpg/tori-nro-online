# TORI resource archive inspection

Last checked: 2026-12-27

## Inspected archive

- Uploaded archive: `20261227-062257.zip`
- ZIP size: 314,672,123 bytes (about 300 MiB)
- Uncompressed entries: 54,892 (including directory entries)
- Uncompressed size: 314,507,130 bytes
- ZIP integrity check: passed; no corrupt member reported.
- Resource root in the archive: `res/`. Extracting the archive at `java-server/` produces the expected `java-server/res/` location without an extra nested `res/res` level.

## PNG inventory and validation

All 54,498 PNG files were read and decoded; no unreadable or invalid PNG was found.

| Resource folder | PNG files |
|---|---:|
| `res/x1/` | 12,795 |
| `res/x2/` | 13,848 |
| `res/x3/` | 13,824 |
| `res/x4/` | 13,870 |
| `res/imageCollision/` | 161 |
| **Total** | **54,498** |

The four zoom sets contain the expected folders: `bg/`, `bgItem/`, `effect/`, `ImgSources/`, `ImgByName/`, `mob/`, and `icon/`. The `img/` subfolder appears in x2-x4 but not x1; no Java source reference to a separate `res/xN/img/` loader was found in the inspected source. Keep the original archive layout unchanged rather than manufacturing a missing folder.

Exact-byte SHA-256 comparison found 51,782 unique PNG contents and 2,716 duplicate file entries. Duplicates occur within and across resource folders. Do not remove them automatically: filenames and zoom-level paths are part of the resource lookup contract.

## Collision images

- `res/imageCollision/` contains 161 PNGs.
- 160 filenames are numeric map IDs, ranging from 0 through 168.
- Numeric IDs absent from this archive: 78, 116, 121, 125, 130, 134, 145, 150, and 164.
- `Untitled-1.png` is the one non-numeric filename.

The loader in `java-server/src/dragon/t/MapTemplate.java` parses numeric filenames and assigns decoded images to `MapTemplate.arrMapTemplate[mapId].imageCollision`; the non-numeric filename is ignored. The missing IDs must be checked against the actual map records/database before deciding whether any collision image is missing.

## Other contents

The archive also contains 144 Java source files, 182 compiled `.class` files, two JARs, and NetBeans project metadata. The current repository already has 144 Java source paths under `java-server/src/`; this count match is not a byte-for-byte source comparison. Do not replace the repository's Maven-adapted Java project with the archive's NetBeans build output or compiled classes without a separate diff and compatibility check.

## Source-derived resource paths

The inspected Java loaders read:
- `res/imageCollision/`
- `res/x1` through `res/x4`
- `res/xN/ImgSources/`
- `res/xN/ImgByName/`
- `res/xN/icon/`
- `res/xN/bgItem/`
- `res/xN/effect/`
- `res/xN/mob/`

Preserve all original paths, names, capitalization, and duplicate files. The archive also includes `bg/`; retain it as supplied.

## Remaining verification before runtime

1. Compare numeric collision IDs with the map IDs actually loaded from the database.
2. Inspect the required SQL data and verify all eight MySQL schemas are installed.
3. Install the resource archive into the server runtime filesystem and run a real startup test with the configured database.
4. Verify runtime resource loading; a successful Java compile alone does not prove that the game server starts.

The archive has now been inventoried and its PNG files validated, but it has **not** yet been installed into the repository or runtime. Do not mark the server as runnable until database setup and a real startup test pass.
