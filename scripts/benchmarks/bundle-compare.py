#!/usr/bin/env python3
"""Compare eager/lazy JS and CSS payloads (plus logo_circle.svg) of two Vite dist/ builds.

Usage:
    python3 bundle-compare.py <baseline-dist> <current-dist>

"Eager" means downloaded at startup: for JS, the entry chunk plus every chunk
it statically imports (transitively) and every modulepreload listed in
dist/index.html; for CSS, every stylesheet `<link>` under `/assets/*.css`
listed in dist/index.html (static sheets outside `/assets/`, such as
`/fonts/fonts.css`, are excluded). Everything else in `assets/` is lazy (loaded
on demand). `logo_circle.svg` is copied from `public/images/` (or `public/`
on older baselines, outside `dist/assets/`) and fetched on first paint.
Sizes are raw bytes and gzip-9. The total rows add eager and lazy back up: a
chunk split moves bytes from eager to lazy, and per-chunk compression overhead
can make the total grow while every individual row improves. Standard library
only; see README.md in this folder.

Static-import edges are recovered by regex over minified output, which makes
the eager/lazy split a heuristic rather than a proof: a string literal that
merely looks like `from "./x.js"` would misclassify a lazy chunk as eager.
Dynamic `import("./x.js")` targets are never matched by that pattern.
"""

import gzip
import os
import re
import sys


def sizes(path):
    with open(path, "rb") as fh:
        data = fh.read()
    return len(data), len(gzip.compress(data, 9))


def within(base, *parts):
    """Resolve base/parts and require the result to stay inside base.

    The dist paths come from the command line; canonicalizing them and
    rejecting anything that escapes the chosen dist directory (via '..'
    segments or symlinks) keeps reads confined to that directory.
    """
    root = os.path.realpath(base)
    target = os.path.realpath(os.path.join(root, *parts))
    if os.path.commonpath([root, target]) != root:
        raise ValueError(f"path escapes dist directory: {target}")
    return target


def analyze(dist):
    root = os.path.realpath(dist)
    if not os.path.isdir(root):
        raise SystemExit(f"dist directory not found: {dist}")
    assets = within(root, "assets")
    files = {
        name: within(root, "assets", name)
        for name in os.listdir(assets)
        if name.endswith(".js")
    }
    with open(within(root, "index.html"), encoding="utf-8") as fh:
        html = fh.read()
    entry_match = re.search(r'<script[^>]+src="(/assets/[^"]+\.js)"', html)
    if not entry_match:
        raise SystemExit(f"no entry script found in {dist}/index.html")
    entry = os.path.basename(entry_match.group(1))
    preloads = []
    for link_tag in re.findall(r"<link\b[^>]*>", html, flags=re.IGNORECASE):
        if not re.search(r'rel=["\']modulepreload["\']', link_tag, flags=re.IGNORECASE):
            continue
        href_match = re.search(r'href=["\'](/assets/[^"\']+\.js)["\']', link_tag)
        if href_match:
            preloads.append(os.path.basename(href_match.group(1)))

    # Transitive closure over static imports only: dynamic import() targets
    # stay lazy unless also statically imported somewhere eager.
    seen = set()
    stack = [entry, *preloads]
    while stack:
        current = stack.pop()
        if current in seen or current not in files:
            continue
        seen.add(current)
        with open(files[current], encoding="utf-8", errors="ignore") as fh:
            code = fh.read()
        static_imports = re.findall(
            r"(?:from|import)\s*[`\"']\./([^\"'`]+)[`\"']", code
        )
        stack.extend(s for s in static_imports if s not in seen)
    lazy = set(files) - seen

    css_files = {
        name: within(root, "assets", name)
        for name in os.listdir(assets)
        if name.endswith(".css")
    }
    eager_css = set()
    for link_tag in re.findall(r"<link\b[^>]*>", html, flags=re.IGNORECASE):
        if not re.search(r'rel=["\']stylesheet["\']', link_tag, flags=re.IGNORECASE):
            continue
        href_match = re.search(r'href=["\'](/assets/[^"\']+\.css)["\']', link_tag)
        if href_match:
            name = os.path.basename(href_match.group(1))
            if name in css_files:
                eager_css.add(name)
    lazy_css = set(css_files) - eager_css

    def total_from(mapping, names):
        raw = gz = 0
        for name in names:
            r, g = sizes(mapping[name])
            raw += r
            gz += g
        return raw, gz

    logo_raw = logo_gz = 0
    for parts in (("images", "logo_circle.svg"), ("logo_circle.svg",)):
        logo = within(root, *parts)
        if os.path.exists(logo):
            logo_raw, logo_gz = sizes(logo)
            break

    eager_raw, eager_gz = total_from(files, seen)
    lazy_raw, lazy_gz = total_from(files, lazy)
    css_eager_raw, css_eager_gz = total_from(css_files, eager_css)
    css_lazy_raw, css_lazy_gz = total_from(css_files, lazy_css)
    return {
        "eager_chunks": len(seen),
        "eager_raw": eager_raw,
        "eager_gzip": eager_gz,
        "lazy_chunks": len(lazy),
        "lazy_raw": lazy_raw,
        "lazy_gzip": lazy_gz,
        "total_raw": eager_raw + lazy_raw,
        "total_gzip": eager_gz + lazy_gz,
        "css_eager_raw": css_eager_raw,
        "css_eager_gzip": css_eager_gz,
        "css_lazy_raw": css_lazy_raw,
        "css_lazy_gzip": css_lazy_gz,
        "css_total_raw": css_eager_raw + css_lazy_raw,
        "css_total_gzip": css_eager_gz + css_lazy_gz,
        "logo_raw": logo_raw,
        "logo_gzip": logo_gz,
    }


def pct(before, after):
    if before == 0:
        return "n/a"
    return f"{(after - before) / before * 100:+.1f}%"


def main():
    if len(sys.argv) != 3:
        raise SystemExit(__doc__.strip())
    try:
        base = analyze(sys.argv[1])
        cur = analyze(sys.argv[2])
    except (OSError, ValueError) as err:
        raise SystemExit(str(err)) from None
    rows = [
        ("JS eager (startup), raw", base["eager_raw"], cur["eager_raw"]),
        ("JS eager, gzip-9", base["eager_gzip"], cur["eager_gzip"]),
        ("JS lazy (on demand), raw", base["lazy_raw"], cur["lazy_raw"]),
        ("JS lazy, gzip-9", base["lazy_gzip"], cur["lazy_gzip"]),
        ("JS total (eager + lazy), raw", base["total_raw"], cur["total_raw"]),
        ("JS total, gzip-9", base["total_gzip"], cur["total_gzip"]),
        ("CSS eager (startup), raw", base["css_eager_raw"], cur["css_eager_raw"]),
        ("CSS eager, gzip-9", base["css_eager_gzip"], cur["css_eager_gzip"]),
        ("CSS lazy (on demand), raw", base["css_lazy_raw"], cur["css_lazy_raw"]),
        ("CSS lazy, gzip-9", base["css_lazy_gzip"], cur["css_lazy_gzip"]),
        ("CSS total (eager + lazy), raw", base["css_total_raw"], cur["css_total_raw"]),
        ("CSS total, gzip-9", base["css_total_gzip"], cur["css_total_gzip"]),
        ("logo_circle.svg, raw", base["logo_raw"], cur["logo_raw"]),
        ("logo_circle.svg, gzip-9", base["logo_gzip"], cur["logo_gzip"]),
    ]
    print(f"{'metric':<30} {'baseline':>12} {'current':>12} {'delta':>8}")
    for label, before, after in rows:
        print(f"{label:<30} {before:>12,} {after:>12,} {pct(before, after):>8}")
    print(
        f"eager chunks: {base['eager_chunks']} -> {cur['eager_chunks']} ; "
        f"lazy chunks: {base['lazy_chunks']} -> {cur['lazy_chunks']}"
    )


if __name__ == "__main__":
    main()
