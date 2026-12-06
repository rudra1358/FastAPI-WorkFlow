import type { Module } from '../../types/content';

const mod: Module = {
  id: 'm06',
  number: 6,
  title: 'Pydantic and Data Validation',
  shortTitle: 'Pydantic',
  tagline: 'Describe your data once with type hints — get parsing, validation, docs and JSON output for free.',
  description: `Every API receives data from the outside world, and the outside world makes mistakes: missing fields, text where a number should be, negative prices, malformed emails. **Pydantic** is the Python library FastAPI uses to check that data *before* your code touches it.

In this module you will describe data with \`BaseModel\` classes, add rules with \`Field()\` and validators, control how models turn back into JSON, and configure models with \`model_config\`. Finally you will see exactly how FastAPI uses those models to validate **requests** (returning a 422 error with a precise explanation) and **responses** (filtering out secrets like password hashes).

Pydantic v2 (with its Rust-powered core) is the version used everywhere in this course. You will also learn the v1 → v2 renames, because many tutorials and older codebases still use the v1 names.`,
  icon: 'ShieldCheck',
  color: 'violet',
  difficulty: 'beginner',
  dependsOn: ['m02', 'm05'],
  outcomes: [
    'Explain why every API must validate incoming data and what Pydantic does about it',
    'Write BaseModel schemas with the right field types, required/optional fields and defaults',
    'Add constraints with Field() and Annotated, including string and number rules',
    'Model nested JSON with nested models and lists of models',
    'Write field validators and model validators (before / after modes)',
    'Serialize models with model_dump / model_dump_json and include / exclude / by_alias / mode="json"',
    'Configure models with model_config = ConfigDict(...) (from_attributes, extra="forbid", str_strip_whitespace…)',
    'Read a FastAPI 422 error body and use response models to filter output',
    'Translate Pydantic v1 code to v2',
  ],
  groups: [
    { id: 'm06-basics', title: 'Pydantic fundamentals', description: 'What Pydantic is, why validation matters, BaseModel, schemas, field types and required vs optional fields.' },
    { id: 'm06-fields', title: 'Fields & constraints', description: 'Field(), constraints, string and number validation, nested models and nested JSON.' },
    { id: 'm06-validators', title: 'Custom validators', description: 'Reusable Annotated validators, @field_validator and @model_validator.' },
    { id: 'm06-serialization', title: 'Serialization & configuration', description: 'Turning models back into dicts/JSON and configuring model behaviour.' },
    { id: 'm06-fastapi', title: 'Pydantic inside FastAPI', description: 'Request validation, response validation and the Pydantic v2 feature set / migration from v1.' },
  ],
  visual: {
    type: 'custom',
    title: 'How Pydantic validates incoming data',
    caption: 'Raw JSON goes in — a typed Python object (or a precise 422 error) comes out.',
    component: 'pydantic-validation',
  },
};

export default mod;
