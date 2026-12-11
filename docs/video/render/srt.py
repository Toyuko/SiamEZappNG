"""Write the subtitle file for one main video from its meta.json.

Usage: python3 srt.py <meta.json> <outdir> <video lang th|en>
The Thai video carries English subtitles and the English video Thai ones, so this writes
siamez-freelancer-howto-th.en.srt or siamez-freelancer-howto-en.th.srt, timed to that video.
"""
import json, sys
meta, out, lang = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
sub = "en" if lang == "th" else "th"
k = 3 if sub == "en" else 2
ts = lambda x: f"{int(x//3600):02d}:{int(x%3600//60):02d}:{int(x%60):02d},{int(round((x%1)*1000)) % 1000:03d}"
with open(f"{out}/siamez-freelancer-howto-{lang}.{sub}.srt", "w", encoding="utf-8") as f:
    for i, c in enumerate(meta["subs"], 1):
        f.write(f"{i}\n{ts(c[0])} --> {ts(c[1])}\n{c[k]}\n\n")
