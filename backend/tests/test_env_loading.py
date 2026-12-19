"""The .env bridge for components that read os.environ directly.

pydantic-settings parses .env into Settings, but the AI engine reads
GEMINI_* / COUNCIL_* from the process environment, so the backend loads the
same file into os.environ at startup.
"""

from __future__ import annotations

import os

from app.core.config import load_env_file

_MARKER = "COUNCIL_TEST_MARKER"


def test_env_file_values_reach_process_environment(tmp_path, monkeypatch):
    env_file = tmp_path / ".env"
    env_file.write_text(f"{_MARKER}=present\n", encoding="utf-8")
    monkeypatch.delenv(_MARKER, raising=False)

    try:
        load_env_file(env_file)
        assert os.environ[_MARKER] == "present"
    finally:
        os.environ.pop(_MARKER, None)


def test_real_environment_wins_over_env_file(tmp_path, monkeypatch):
    env_file = tmp_path / ".env"
    env_file.write_text(f"{_MARKER}=from-file\n", encoding="utf-8")
    monkeypatch.setenv(_MARKER, "from-process")

    load_env_file(env_file)

    assert os.environ[_MARKER] == "from-process"


def test_missing_env_file_is_ignored(tmp_path):
    load_env_file(tmp_path / "does-not-exist.env")
