"""Imports every Data/DT_*.json as a DataTable under /Game/ZeroBook/Tables, then reads each one back and compares it with its file.

Run from the repository root with the project closed in the editor:
UnrealEditor-Cmd "$PWD/unreal/ZeroBook.uproject" -run=pythonscript -script="$PWD/unreal/Scripts/import_tables.py" -EnablePlugins=PythonScriptPlugin
"""
import glob
import json
import os

import unreal

DATA = os.path.join(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir()), "Data")
FOLDER = "/Game/ZeroBook/Tables"
LIB = unreal.DataTableFunctionLibrary


def gaps(want, got, path):
    """Every place where the table differs from the file. The table may hold more (alpha of a colour)."""
    if isinstance(want, dict):
        if not isinstance(got, dict):
            return [f"{path}: {got!r} is no struct"]
        low = {k.lower(): v for k, v in got.items()}
        return [g for k, v in want.items() for g in (gaps(v, low[k.lower()], f"{path}.{k}") if k.lower() in low else [f"{path}.{k}: missing"])]
    if isinstance(want, list):
        if not isinstance(got, list) or len(got) != len(want):
            return [f"{path}: list differs"]
        return [g for i, v in enumerate(want) for g in gaps(v, got[i], f"{path}[{i}]")]
    if isinstance(want, (int, float)) and not isinstance(want, bool):
        same = isinstance(got, (int, float)) and abs(want - got) <= 1e-5 * max(1, abs(want))
    else:
        same = want == got
    return [] if same else [f"{path}: {want!r} became {got!r}"]


def bring(file):
    name = os.path.splitext(os.path.basename(file))[0]
    struct = unreal.load_object(None, f"/Script/ZeroBook.ZeroBook{name[3:]}Row")
    if not struct:
        return [f"{name}: no row struct"]
    path = f"{FOLDER}/{name}"
    table = unreal.load_asset(path) if unreal.EditorAssetLibrary.does_asset_exist(path) else None
    if not table:
        factory = unreal.DataTableFactory()
        factory.set_editor_property("struct", struct)
        table = unreal.AssetToolsHelpers.get_asset_tools().create_asset(name, FOLDER, unreal.DataTable, factory)
    if not table or not LIB.fill_data_table_from_json_file(table, file, struct):
        return [f"{name}: import failed"]
    with open(file, encoding="utf-8") as f:
        want = json.load(f)
    got = json.loads(LIB.export_data_table_to_json_string(table))
    bad = gaps(want, got, name)
    if not bad and not unreal.EditorAssetLibrary.save_loaded_asset(table, False):
        bad = [f"{name}: not saved"]
    unreal.log(f"ZeroBook table {name}: {len(got)} rows, {len(bad)} gaps")
    return bad


files = sorted(glob.glob(os.path.join(DATA, "DT_*.json")))
bad = [] if files else ["no files found"]
for file in files:
    try:
        bad += bring(file)
    except Exception as e:
        bad.append(f"{os.path.basename(file)}: {e}")
for line in bad[:60]:
    unreal.log_error(f"ZeroBook {line}")
unreal.log(f"ZeroBook import done: {len(files)} tables, {len(bad)} gaps")
if bad:
    raise RuntimeError(f"{len(bad)} gaps between the tables and their files")
