"""Build a Pydantic model AT RUNTIME from a model's declared feature schema.

Each registered model has different inputs, so we can't write the classes by hand.
`create_model` is Pydantic's factory for that: we get the same validation (types,
ranges, allowed values, extra fields forbidden) and the same 422 error format as a
normal FastAPI body - plus a JSON schema we can publish for clients.
"""
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, create_model

from app.schemas import FeatureSpec

PY_TYPES: dict[str, Any] = {"float": float, "int": int, "bool": bool}


def build_input_model(model_name: str, version: int, features: list[FeatureSpec]) -> type[BaseModel]:
    fields: dict[str, Any] = {}
    for f in features:
        if f.type == "category":
            annotation: Any = Literal[tuple(f.allowed)]  # only these exact strings are accepted
        else:
            annotation = PY_TYPES[f.type]
        constraints = {"description": f.description}
        if f.type in ("float", "int"):
            constraints |= {"ge": f.ge, "le": f.le}
        if f.required:
            fields[f.name] = (annotation, Field(..., **constraints))  # ... = required
        else:
            fields[f.name] = (annotation | None, Field(None, **constraints))
    class_name = "".join(part.title() for part in model_name.split("-")) + f"V{version}Input"
    # extra="forbid": a typo like "sepal_lenght" is an error instead of being silently ignored.
    # strict-ish numbers: allow ints for floats, but reject "abc".
    return create_model(class_name, __config__=ConfigDict(extra="forbid"), **fields)
