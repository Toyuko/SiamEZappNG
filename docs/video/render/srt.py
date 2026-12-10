"""Write Thai and English .srt subtitle files from a main-mode meta.json."""
import json, sys
meta = json.load(open(sys.argv[1])); out = sys.argv[2]
ts = lambda x: f"{int(x//3600):02d}:{int(x%3600//60):02d}:{int(x%60):02d},{int(round((x%1)*1000)):03d}"
for k, lang in ((2, "th"), (3, "en")):
    with open(f"{out}/subtitles-{lang}.srt", "w", encoding="utf-8") as f:
        for i, c in enumerate(meta["subs"], 1):
            f.write(f"{i}\n{ts(c[0])} --> {ts(c[1])}\n{c[k]}\n\n")
