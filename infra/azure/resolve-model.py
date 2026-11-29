#!/usr/bin/env python3
"""Pick a version and a SKU for a model in a region.

Reads the JSON of `az cognitiveservices model list -l <region>` and prints one line:

    <version>\t<sku>

Model availability is per region and per SKU: `Standard` (regional) is not offered
everywhere, and a hardcoded pair fails the apply with InvalidResourceProperties. Every
candidate is printed to stderr so the run log says what was actually available.

    python3 resolve-model.py models.json gpt-4o-mini [version]
"""
import json
import sys

# Regional first, then the wider ones. Same model, different data residency; the demo cares
# about availability, not about where the tokens are processed.
PREFERENCE = ["Standard", "DataZoneStandard", "GlobalStandard", "GlobalBatch"]


def main() -> int:
    if len(sys.argv) < 3:
        print(__doc__, file=sys.stderr)
        return 2
    path, wanted = sys.argv[1], sys.argv[2]
    pinned = sys.argv[3] if len(sys.argv) > 3 else ""

    with open(path, encoding="utf-8") as handle:
        models = json.load(handle)

    candidates = []
    for entry in models:
        model = entry.get("model") or {}
        if model.get("name") != wanted:
            continue
        version = model.get("version") or ""
        if pinned and version != pinned:
            continue
        status = (entry.get("lifecycleStatus") or "").lower()
        # A deprecated or retiring version cannot be used for a new deployment at all:
        # Azure answers ServiceModelDeprecating, not a warning.
        if any(word in status for word in ("deprecat", "retir")):
            continue
        for sku in model.get("skus") or []:
            name = sku.get("name") or ""
            if name not in PREFERENCE:
                continue
            candidates.append((PREFERENCE.index(name), version, name, status))

    for _, version, name, status in sorted(candidates, reverse=True):
        print(f"candidate: {wanted} {version} {name} {status}", file=sys.stderr)

    if not candidates:
        print(
            f"No usable version/SKU for {wanted} here. Models offered: "
            + ", ".join(sorted({(e.get('model') or {}).get('name') or '?' for e in models})),
            file=sys.stderr,
        )
        return 1

    # GA before preview (a preview version is retired without notice), then the best SKU,
    # then the newest version. Two stable sorts, so the newest wins inside the same bucket.
    by_version = sorted(candidates, key=lambda c: c[1], reverse=True)
    _, version, name, _ = sorted(by_version, key=lambda c: (c[3].startswith("preview"), c[0]))[0]
    print(f"{version}\t{name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
