"""Applies PulseMatch Plus to the project in the current folder.
Safe to run more than once. Only ADDS things; originals are backed up first."""
import json, os, re, shutil, sys

root = os.getcwd()
app_py = os.path.join(root, "app.py")
if not os.path.exists(app_py):
    sys.exit("app.py not found in " + root + " - run this from the project folder.")
if not os.path.isdir(os.path.join(root, "plus")):
    sys.exit("plus/ folder is missing. Unzip pulsematch_plus.zip into the project first.")

# 1) backup (once)
bk = os.path.join(root, "backup_before_plus")
os.makedirs(bk, exist_ok=True)
for f in ("app.py", "vercel.json", "requirements.txt"):
    src = os.path.join(root, f)
    dst = os.path.join(bk, f)
    if os.path.exists(src) and not os.path.exists(dst):
        shutil.copy2(src, dst)

# 2) hook into app.py (adds 6 lines, removes nothing)
code = open(app_py, encoding="utf-8").read()
if "init_plus" in code:
    print("app.py already has PulseMatch Plus - skipping")
else:
    hook = (
        "\n# --- PulseMatch Plus (hospitals/blood banks, urgency range, donor consent) ---\n"
        "try:\n"
        "    from plus import init_plus\n"
        "    init_plus(app, DB)\n"
        "except Exception as _plus_err:  # never block the main app\n"
        "    print('PulseMatch Plus not loaded:', _plus_err)\n\n"
    )
    m = re.search(r"^if __name__\s*==\s*['\"]__main__['\"]\s*:", code, re.M)
    code = (code[: m.start()] + hook + code[m.start():]) if m else (code.rstrip("\n") + "\n" + hook)
    open(app_py, "w", encoding="utf-8").write(code)
    print("app.py updated")

# 3) make sure Vercel ships the plus/ folder
vj = os.path.join(root, "vercel.json")
if os.path.exists(vj):
    try:
        cfg = json.load(open(vj, encoding="utf-8"))
        changed = False
        for b in cfg.get("builds", []):
            inc = b.setdefault("config", {}).setdefault("includeFiles", [])
            if "plus/**" not in inc:
                inc.append("plus/**")
                changed = True
        if changed:
            json.dump(cfg, open(vj, "w", encoding="utf-8"), indent=2)
            print("vercel.json updated")
    except Exception as e:
        print("vercel.json not changed:", e)

# 4) keep local database / logs out of git
gi = os.path.join(root, ".gitignore")
have = open(gi).read() if os.path.exists(gi) else ""
add = [x for x in (".venv/", "app.log", "__pycache__/") if x not in have]
if add:
    open(gi, "a").write(("\n" if have and not have.endswith("\n") else "") + "\n".join(add) + "\n")
print("PulseMatch Plus applied.")
