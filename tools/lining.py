# Makes a font's lining figures its ordinary ones, so numbers sit level in canvas text too.
# Needs fonttools and brotli. Usage: python3 tools/lining.py breakwater/fonts/*.woff2  (after tools/fonts.mjs)
import sys
from fontTools.ttLib import TTFont
for f in sys.argv[1:]:
    t = TTFont(f); gsub = t['GSUB'].table; swap = {}
    for r in gsub.FeatureList.FeatureRecord:
        if r.FeatureTag == 'lnum':
            for i in r.Feature.LookupListIndex:
                for st in gsub.LookupList.Lookup[i].SubTable: swap.update(getattr(getattr(st, 'ExtSubTable', st), 'mapping', {}))
    n = 0
    for c in t['cmap'].tables:
        for code in range(48, 58):
            if c.cmap.get(code) in swap: c.cmap[code] = swap[c.cmap[code]]; n += 1
    t.flavor = 'woff2'; t.save(f); print(f, n, 'figures')
