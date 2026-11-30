"""Corrige la extensión de los literales LOTAIP descargados del portal DPE.

Antes, si el portal enviaba un nombre sin extensión ("Numeral 4. diccionario"),
el scraper guardaba el archivo como "..._Numeral_4. diccionario". Son CSV, así
que este script los renombra a ".csv" y actualiza Evidence.file_path/file_type.

Uso (desde backend/):
    python scripts/fix_lotaip_csv_extensions.py           # solo muestra cambios
    python scripts/fix_lotaip_csv_extensions.py --apply   # aplica
"""
import os
import sys
from pathlib import Path

BASE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BASE))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

import django  # noqa: E402

django.setup()

from django.conf import settings  # noqa: E402
from django.db import transaction  # noqa: E402

from core.models import Evidence  # noqa: E402


def looks_like_html(path):
    with open(path, "rb") as f:
        head = f.read(512).lstrip(b"\xef\xbb\xbf").lstrip().lower()
    return head.startswith(b"<!doctype html") or head.startswith(b"<html")


def main(apply):
    media = Path(settings.MEDIA_ROOT)
    qs = (Evidence.objects
          .filter(indicator__code__startswith="LOTAIP-")
          .exclude(file_path="")
          .exclude(file_path__isnull=True)
          .exclude(file_path__iendswith=".csv"))

    renamed, skipped = 0, []
    with transaction.atomic():
        for ev in qs:
            old = media / ev.file_path
            if not old.exists():
                skipped.append((ev.id, ev.file_path, "no existe en disco"))
                continue
            if old.suffix.lower() in (".xlsx", ".xls", ".pdf", ".docx", ".doc"):
                skipped.append((ev.id, ev.file_path, "formato real distinto de CSV"))
                continue
            if looks_like_html(old):
                skipped.append((ev.id, ev.file_path, "contenido HTML, no CSV"))
                continue

            new = old.with_name(f"{old.stem}.csv")
            n = 2
            while new.exists() and new != old:
                new = old.with_name(f"{old.stem}_{n}.csv")
                n += 1

            new_rel = new.relative_to(media).as_posix()
            print(f"[{ev.id}] {ev.file_path}\n      -> {new_rel}")
            if apply:
                old.rename(new)
                ev.file_path = new_rel
                ev.file_type = "CSV"
                ev.save(update_fields=["file_path", "file_type"])
            renamed += 1

    for ev_id, path, why in skipped:
        print(f"OMITIDO [{ev_id}] {path}: {why}")
    verb = "Renombrados" if apply else "Se renombrarían"
    print(f"\n{verb}: {renamed} | Omitidos: {len(skipped)}")
    if not apply:
        print("Ejecuta con --apply para aplicar los cambios.")


if __name__ == "__main__":
    main(apply="--apply" in sys.argv)
