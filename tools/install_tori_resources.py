#!/usr/bin/env python3
"""Safely install the original TORI res/ tree from a supplied resource ZIP.

Finds the resource directory whether it is at ZIP root or under a single
source-project folder. SQL, Java source, and unrelated files are ignored.
"""
from __future__ import annotations

import argparse
import os
from pathlib import Path, PurePosixPath
import shutil
import sys
import tempfile
import zipfile

REQUIRED_DIRS = (
    "imageCollision",
    "x1/bg", "x1/bgItem", "x1/effect", "x1/ImgSources",
    "x1/ImgByName", "x1/mob", "x1/icon",
    "x2/bg", "x2/bgItem", "x2/effect", "x2/ImgSources",
    "x2/ImgByName", "x2/mob", "x2/icon",
    "x3/bg", "x3/bgItem", "x3/effect", "x3/ImgSources",
    "x3/ImgByName", "x3/mob", "x3/icon",
    "x4/bg", "x4/bgItem", "x4/effect", "x4/ImgSources",
    "x4/ImgByName", "x4/mob", "x4/icon",
)
RESOURCE_ROOTS = {"imageCollision", "x1", "x2", "x3", "x4"}


def safe_member(name: str) -> PurePosixPath | None:
    member = PurePosixPath(name)
    if member.is_absolute() or any(part in ("", ".", "..") for part in member.parts):
        raise ValueError(f"Unsafe ZIP path: {name!r}")
    parts = member.parts
    for index, part in enumerate(parts):
        if part == "res" and index + 1 < len(parts) and parts[index + 1] in RESOURCE_ROOTS:
            return PurePosixPath(*parts[index + 1:])
    return None


def install(archive: Path, java_server: Path) -> tuple[int, int]:
    destination = java_server / "res"
    if destination.exists():
        raise FileExistsError(f"{destination} already exists; refusing to overwrite resources")
    if not archive.is_file():
        raise FileNotFoundError(f"Resource ZIP not found: {archive}")

    java_server.mkdir(parents=True, exist_ok=True)
    temp_root = Path(tempfile.mkdtemp(prefix=".tori-res-", dir=java_server))
    png_count = file_count = 0
    seen: set[str] = set()
    try:
        with zipfile.ZipFile(archive) as zf:
            bad_member = zf.testzip()
            if bad_member:
                raise ValueError(f"ZIP integrity check failed at: {bad_member}")
            for info in zf.infolist():
                relative = safe_member(info.filename)
                if relative is None or info.is_dir():
                    continue
                mode = (info.external_attr >> 16) & 0xFFFF
                if mode and (mode & 0o170000) == 0o120000:
                    raise ValueError(f"Symlink entry is not allowed: {info.filename}")
                key = relative.as_posix()
                if key in seen:
                    continue
                seen.add(key)
                target = temp_root.joinpath(*relative.parts)
                target.parent.mkdir(parents=True, exist_ok=True)
                with zf.open(info) as source, target.open("wb") as output:
                    shutil.copyfileobj(source, output)
                file_count += 1
                png_count += target.suffix.lower() == ".png"

        missing = [name for name in REQUIRED_DIRS if not (temp_root / name).is_dir()]
        if missing:
            raise ValueError("Archive is missing required resource folders: " + ", ".join(missing))
        if png_count < 50000:
            raise ValueError(f"Only {png_count} PNG files found; expected at least 50,000.")
        os.replace(temp_root, destination)
        return file_count, png_count
    except Exception:
        shutil.rmtree(temp_root, ignore_errors=True)
        raise


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="Path to original TORI resource ZIP")
    parser.add_argument("--java-server", type=Path,
                        default=Path(__file__).resolve().parents[1] / "java-server")
    args = parser.parse_args()
    try:
        files, pngs = install(args.archive.expanduser().resolve(), args.java_server.resolve())
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    print(f"Installed {files:,} resource files ({pngs:,} PNGs).")
    print(f"Destination: {args.java_server.resolve() / 'res'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
