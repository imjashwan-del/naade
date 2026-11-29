import os
import shutil
import zipfile
import time

SOURCE_DIR = r"C:\Users\lenovo\Downloads\IKAT web22"
DOWNLOADS_DIR = r"C:\Users\lenovo\Downloads"
TARGET_ZIP = os.path.join(DOWNLOADS_DIR, "NAADE_Store_Latest.zip")
BACKUP_ZIP = os.path.join(DOWNLOADS_DIR, f"NAADE_Store_Latest.backup_{int(time.time())}.zip")
LOCAL_ZIP = os.path.join(SOURCE_DIR, "NAADE_Store_Latest.zip")

EXCLUDE_DIRS = {"node_modules", ".next", ".vercel", "__pycache__"}
EXCLUDE_EXTS = {".zip", ".tmp"}

def create_zip():
    # 1. Backup original zip if it exists and backup doesn't already exist
    if os.path.exists(TARGET_ZIP):
        # find if there is already a backup
        backups = [f for f in os.listdir(DOWNLOADS_DIR) if f.startswith("NAADE_Store_Latest.backup_")]
        if not backups:
            print(f"Creating safety backup of existing zip to: {BACKUP_ZIP}")
            shutil.copy2(TARGET_ZIP, BACKUP_ZIP)

    # 2. Package all source files
    print(f"Archiving files from {SOURCE_DIR} into {TARGET_ZIP}...")
    temp_zip = os.path.join(DOWNLOADS_DIR, "NAADE_Store_Latest_temp.zip")
    if os.path.exists(temp_zip):
        os.remove(temp_zip)

    count = 0
    with zipfile.ZipFile(temp_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        for root, dirs, files in os.walk(SOURCE_DIR):
            dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]
            for file in files:
                ext = os.path.splitext(file)[1].lower()
                if ext in EXCLUDE_EXTS:
                    continue
                full_path = os.path.join(root, file)
                rel_path = os.path.relpath(full_path, SOURCE_DIR).replace("\\", "/")

                try:
                    st = os.stat(full_path)
                    mtime = time.localtime(st.st_mtime)
                    if mtime.tm_year < 1980 or mtime.tm_year > 2099:
                        dt = (2026, 11, 27, 21, 0, 0)
                    else:
                        dt = mtime[:6]
                except Exception:
                    dt = (2026, 11, 27, 21, 0, 0)

                zinfo = zipfile.ZipInfo(rel_path, dt)
                zinfo.compress_type = zipfile.ZIP_DEFLATED
                # Preserve file permissions
                zinfo.external_attr = 0o644 << 16
                with open(full_path, "rb") as f:
                    zf.writestr(zinfo, f.read())
                count += 1

    # Replace target zip with temp zip
    if os.path.exists(TARGET_ZIP):
        os.remove(TARGET_ZIP)
    os.rename(temp_zip, TARGET_ZIP)

    # Also place a copy inside the local project folder
    shutil.copy2(TARGET_ZIP, LOCAL_ZIP)

    stat = os.stat(TARGET_ZIP)
    size_mb = stat.st_size / (1024 * 1024)
    print(f"SUCCESS: Packaged {count} files into {TARGET_ZIP} ({size_mb:.2f} MB)")
    print(f"SUCCESS: Copied latest zip into {LOCAL_ZIP}")

if __name__ == "__main__":
    create_zip()
