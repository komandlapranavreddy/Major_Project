"""Package the readable Model 3 sources as a single private Kaggle kernel."""
import argparse
import ast
from base64 import b64decode, b64encode
import hashlib
import io
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

HERE = Path(__file__).resolve().parent
ATTACHMENT = HERE.parents[1] / "PASTE_MODEL3_INTO_KAGGLE_OR_COLAB.py"

def build(folder, kernel_id, smoke, source_kernel=None, steps=None):
    wrapper = ATTACHMENT.read_text(encoding="utf-8-sig")
    assignment = next(node for node in ast.parse(wrapper).body
                      if isinstance(node, ast.Assign) and isinstance(node.targets[0], ast.Name)
                      and node.targets[0].id == "payload")
    original = b64decode(ast.literal_eval(assignment.value.args[0]), validate=True)
    with ZipFile(io.BytesIO(original)) as source:
        baseline = source.read("original_fixed_window_dev.json")
    payload = io.BytesIO()
    with ZipFile(payload, "w", ZIP_DEFLATED) as archive:
        for name in ("run_model3.py", "train_document_v2.py"):
            archive.write(HERE / name, name)
        archive.writestr("original_fixed_window_dev.json", baseline)
    data = payload.getvalue()
    lines = wrapper.splitlines(keepends=True)
    prefix = "".join(lines[:assignment.lineno-1])
    setup = "".join(lines[assignment.end_lineno:wrapper.splitlines().index("run_visible(args, cwd=str(code))")])
    setup = setup.replace(hashlib.sha256(original).hexdigest(), hashlib.sha256(data).hexdigest())
    extra = ["--smoke"] if smoke else (["--segment-steps", str(steps)] if steps else [])
    if source_kernel:
        extra += ["--previous", source_kernel]
    folder.mkdir(parents=True, exist_ok=True)
    script = prefix + f"payload = base64.b64decode({b64encode(data).decode()!r})\n" + setup
    script += f"args.extend({extra!r})\nrun_visible(args, cwd=str(code))\n"
    compile(script, "model3_kaggle.py", "exec")
    notebook = {
        "cells": [{"cell_type": "code", "execution_count": None, "metadata": {}, "outputs": [],
                   "source": script.splitlines(keepends=True)}],
        "metadata": {"kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"}},
        "nbformat": 4, "nbformat_minor": 4,
    }
    (folder / "model3_kaggle.ipynb").write_text(json.dumps(notebook), encoding="utf-8")
    metadata = {"id": kernel_id, "title": kernel_id.split("/")[-1].replace("-", " ").title(),
                "code_file": "model3_kaggle.ipynb", "language": "python", "kernel_type": "notebook",
                "is_private": True, "enable_gpu": True, "enable_internet": True,
                "kernel_sources": [source_kernel] if source_kernel else [],
                "dataset_sources": [], "competition_sources": []}
    (folder / "kernel-metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("id")
    parser.add_argument("--smoke", action="store_true")
    parser.add_argument("--source-kernel")
    parser.add_argument("--segment-steps", type=int)
    args = parser.parse_args()
    build(args.folder, args.id, args.smoke, args.source_kernel, args.segment_steps)

