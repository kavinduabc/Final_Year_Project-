from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

_root_file = Path(__file__).resolve().parent.parent / "app.py"
_spec = spec_from_file_location("ecg_prediction_app", _root_file)
if _spec is None or _spec.loader is None:
    raise ImportError(f"Could not load application module from {_root_file}")

_module = module_from_spec(_spec)
_spec.loader.exec_module(_module)

app = _module.app
