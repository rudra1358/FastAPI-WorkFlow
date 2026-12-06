import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-serialization',
    moduleId: 'm06',
    groupId: 'm06-serialization',
    title: 'Serialization',
    summary: 'Serialization is turning a model back into plain data (dict or JSON) — and controlling exactly how each value is written out.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 18,
    prerequisites: ['pydantic-basemodel', 'what-is-json'],
    related: ['pydantic-model-dump', 'pydantic-response-validation', 'response-model'],
    keywords: ['serialization', 'serialize', 'field_serializer', 'computed_field', 'JSON', 'model_dump_json', 'deserialization'],
    learningObjectives: [
      'Explain serialization vs deserialization (validation)',
      'Customise how a field is written with @field_serializer',
      'Add derived values to the output with @computed_field',
    ],
    what:
      '**Serialization** = converting a Python object into a format that can be sent or stored, like a dict or a JSON string. The opposite direction — JSON → validated object — is **deserialization** (in Pydantic, *validation*).\n\nPydantic serializes with `model_dump()` (→ dict) and `model_dump_json()` (→ JSON string). You can customise the output with `@field_serializer` and add calculated fields with `@computed_field`.',
    why: 'HTTP responses are text. Types like `datetime`, `Decimal`, `UUID` or `Enum` cannot go into JSON as-is, so they must be converted (ISO date strings, decimal strings…). You also often want to format values (dates as "01 Apr 2026"), add derived values (total with tax) or hide fields (passwords).',
    how:
      '1. You call `model_dump()` / `model_dump_json()` — or FastAPI does it for you when returning a response.\n2. Pydantic walks every field (and nested model).\n3. If a `@field_serializer` exists for a field, it is used; otherwise the default rule for the type applies.\n4. `@computed_field` properties are evaluated and added to the output.\n5. Options such as `include`, `exclude`, `by_alias` and `mode="json"` filter and shape the result (see *Model Dumping*).',
    when: 'Whenever data leaves your program: API responses, caching to Redis, writing files, sending messages to queues, logging structured data.',
    whenNot: 'Do not hand-build response dicts field by field (`{"id": user.id, ...}`) — let the model serialize itself so the output always matches the schema.',
    where: 'Every FastAPI response (FastAPI serializes through the response model), event payloads, cached objects.',
    analogy: 'Validation is unpacking a delivery box and checking each item. Serialization is packing items back into a box with a label, ready to ship — fragile things (dates, decimals) get wrapped in a shippable form (strings).',
    explanation: [
      {
        heading: 'Python mode vs JSON mode',
        body: '`model_dump()` keeps Python objects (`Decimal("100.00")`, `datetime(...)`). `model_dump(mode="json")` converts them to JSON-compatible types (`"100.00"`, `"2026-04-01T12:00:00"`). `model_dump_json()` gives a JSON **string** directly.',
      },
      {
        heading: '@field_serializer',
        body: 'A method decorated with `@field_serializer("field")` receives the value and returns what should be written instead. It affects every dump (both modes) unless you use `when_used="json"`.',
      },
      {
        heading: '@computed_field',
        body: 'Put `@computed_field` above a `@property` and its value appears in dumps and in the JSON Schema (read-only). Good for derived values like `full_name` or `amount_with_tax`.',
      },
    ],
    examples: [
      {
        id: 'serialization-demo',
        title: 'Custom output with serializers and computed fields',
        language: 'python',
        filename: 'serialization.py',
        description: 'A date is formatted, a computed tax amount is added and the password is excluded from the outgoing JSON.',
        code: `from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, computed_field, field_serializer


class Invoice(BaseModel):
    number: str
    amount: Decimal
    issued_at: datetime
    customer_password: str  # should never leave the server!

    @computed_field
    @property
    def amount_with_tax(self) -> Decimal:
        return round(self.amount * Decimal("1.18"), 2)

    @field_serializer("issued_at")
    def format_date(self, value: datetime) -> str:
        return value.strftime("%d %b %Y")


inv = Invoice(number="INV-7", amount="100.00", issued_at="2026-04-01T12:00:00",
              customer_password="hunter2")

print(inv.model_dump())
print(inv.model_dump(mode="json", exclude={"customer_password"}))
print(inv.model_dump_json(exclude={"customer_password"}))`,
        lineByLine: [
          { lines: '13-16', text: 'A computed field: not stored, calculated from `amount` whenever the model is dumped.' },
          { lines: '18-20', text: 'Custom format for `issued_at` in every dump.' },
          { lines: '26', text: 'Python mode: Decimals stay Decimals, and the password is (dangerously) included.' },
          { lines: '27', text: 'JSON mode: Decimals become strings; the password is excluded.' },
          { lines: '28', text: 'A ready-to-send JSON string.' },
        ],
        output: `{'number': 'INV-7', 'amount': Decimal('100.00'), 'issued_at': '01 Apr 2026', 'customer_password': 'hunter2', 'amount_with_tax': Decimal('118.00')}
{'number': 'INV-7', 'amount': '100.00', 'issued_at': '01 Apr 2026', 'amount_with_tax': '118.00'}
{"number":"INV-7","amount":"100.00","issued_at":"01 Apr 2026","amount_with_tax":"118.00"}`,
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      { mistake: 'Calling `json.dumps(model.model_dump())` on models with dates or Decimals.', why: 'The standard json module cannot serialize datetime/Decimal → TypeError.', fix: 'Use `model.model_dump_json()` or `model_dump(mode="json")`.' },
      { mistake: 'Relying on remembering `exclude={"password"}` everywhere.', why: 'One forgotten call leaks secrets.', fix: 'Use a separate output schema without secret fields (response_model).' },
    ],
    bestPractices: [
      'Use response models as the main way to control API output; use serializers for formatting.',
      'Send Decimals as strings in JSON (Pydantic’s default) so clients do not lose precision.',
      'Keep computed fields cheap — they run on every dump.',
    ],
    realWorld: 'An invoicing API returns `amount` and a computed `amount_with_tax` as decimal strings, dates in ISO format for machines, and generates the PDF with a separate model whose `@field_serializer` formats dates for humans.',
    quiz: [
      { question: 'What is the output type of `model_dump_json()`?', options: ['dict', 'str (JSON text)', 'bytes', 'a model'], answer: 1, explanation: 'model_dump_json returns a JSON string; model_dump returns a dict.' },
      { question: 'How does a Decimal appear in `model_dump(mode="json")`?', options: ['As a float', 'As a string', 'As a Decimal', 'It is dropped'], answer: 1, explanation: 'JSON mode converts Decimal to a string to keep precision.' },
      { question: 'What does @computed_field do?', options: ['Validates a field', 'Adds a property’s value to the serialized output', 'Makes a field required', 'Caches the model'], answer: 1, explanation: 'Computed fields appear in dumps and in the JSON Schema.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-model-dump',
    moduleId: 'm06',
    groupId: 'm06-serialization',
    title: 'Model Dumping (model_dump & model_dump_json)',
    summary: 'model_dump() and model_dump_json() with include, exclude, by_alias, exclude_none, exclude_unset and mode="json" — plus model_copy.',
    kind: 'tool',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['pydantic-serialization'],
    related: ['pydantic-creating-schemas', 'pydantic-field', 'pydantic-v2-features'],
    keywords: ['model_dump', 'model_dump_json', 'include', 'exclude', 'by_alias', 'exclude_none', 'exclude_unset', 'mode json', 'model_copy', 'dict()'],
    learningObjectives: [
      'Choose between model_dump and model_dump_json',
      'Filter output with include / exclude (also nested)',
      'Use exclude_unset for PATCH and by_alias for camelCase output',
    ],
    what:
      '`model_dump()` converts a model to a Python `dict`; `model_dump_json()` converts it to a JSON `str`. Both accept the same options to control which fields appear and how. (In Pydantic v1 these were `.dict()` and `.json()`.)',
    why: 'You constantly need slightly different views of the same object: without the password for a response, only changed fields for a database UPDATE, with camelCase keys for a JavaScript client, JSON-safe values for caching.',
    how:
      'The main options:\n- `include={"a", "b"}` — only these fields\n- `exclude={"password"}` — all but these (nested: `exclude={"address": {"pincode"}}`)\n- `by_alias=True` — use aliases as keys\n- `exclude_none=True` — drop fields whose value is None\n- `exclude_unset=True` — drop fields not explicitly provided at creation\n- `exclude_defaults=True` — drop fields equal to their default\n- `mode="json"` — JSON-compatible values (dates → strings) while still returning a dict\n- `model_dump_json(indent=2)` — pretty JSON\n\nAnd `model_copy(update={...})` creates a modified copy (note: the update is **not** validated).',
    when: 'Saving to a DB (`**payload.model_dump()`), PATCH updates (`exclude_unset`), caching (`model_dump_json`), logging, building responses for non-FastAPI consumers.',
    whenNot: 'In a FastAPI endpoint you usually just `return` the model — FastAPI dumps it via the response model for you.',
    where: '`crud.create_user(db, **user_in.model_dump(exclude={"password"}))`, `redis.set(key, item.model_dump_json())`, PATCH handlers.',
    explanation: [
      {
        heading: 'model_dump vs model_dump_json',
        body: '- `model_dump()` → `dict` with Python objects (dates stay `date`).\n- `model_dump(mode="json")` → `dict` with JSON-safe values (dates become strings).\n- `model_dump_json()` → `str` of JSON, produced in Rust (fastest for sending/caching).',
      },
      {
        heading: 'exclude_unset vs exclude_none vs exclude_defaults',
        body: '- `exclude_unset` — drop fields the caller did not provide (best for PATCH).\n- `exclude_none` — drop fields whose value is None (even if provided).\n- `exclude_defaults` — drop fields whose value equals the default (even if provided).',
      },
    ],
    examples: [
      {
        id: 'model-dump-options',
        title: 'Every dump option, side by side',
        language: 'python',
        filename: 'dump_options.py',
        description: 'Each numbered line shows one option. Compare 1 (Python objects) with 2 (JSON-safe values).',
        code: `from datetime import date

from pydantic import BaseModel, Field


class Address(BaseModel):
    city: str
    pincode: str


class Employee(BaseModel):
    emp_id: int = Field(alias="empId")
    name: str
    salary: float
    joined: date
    manager: str | None = None
    address: Address


e = Employee(empId=7, name="Asha", salary=85000, joined="2024-06-01",
             address={"city": "Pune", "pincode": "411001"})

print("1", e.model_dump())
print("2", e.model_dump(mode="json"))
print("3", e.model_dump(include={"name", "joined"}))
print("4", e.model_dump(exclude={"salary": True, "address": {"pincode"}}))
print("5", e.model_dump(by_alias=True, include={"emp_id"}))
print("6", e.model_dump(exclude_none=True, include={"name", "manager"}))
print("7", e.model_dump(exclude_unset=True, include={"name", "manager"}))
print("8", e.model_dump_json(indent=2, include={"emp_id", "joined"}))
copy = e.model_copy(update={"salary": 90000})
print("9", copy.salary, e.salary)`,
        lineByLine: [
          { lines: '23', text: 'Default: Python types (date object), Python field names, nested model as a nested dict.' },
          { lines: '24', text: '`mode="json"`: the date becomes "2024-06-01".' },
          { lines: '25-26', text: 'include/exclude; exclude can reach into nested models.' },
          { lines: '27', text: 'by_alias: `emp_id` is written as `empId`.' },
          { lines: '28-29', text: '`manager` is None (6) and was never set (7), so both drop it.' },
          { lines: '30', text: 'Pretty JSON string.' },
          { lines: '31-32', text: 'model_copy: original unchanged. Note 90000 stays an int — updates are NOT validated.' },
        ],
        output: `1 {'emp_id': 7, 'name': 'Asha', 'salary': 85000.0, 'joined': datetime.date(2024, 6, 1), 'manager': None, 'address': {'city': 'Pune', 'pincode': '411001'}}
2 {'emp_id': 7, 'name': 'Asha', 'salary': 85000.0, 'joined': '2024-06-01', 'manager': None, 'address': {'city': 'Pune', 'pincode': '411001'}}
3 {'name': 'Asha', 'joined': datetime.date(2024, 6, 1)}
4 {'emp_id': 7, 'name': 'Asha', 'joined': datetime.date(2024, 6, 1), 'manager': None, 'address': {'city': 'Pune'}}
5 {'empId': 7}
6 {'name': 'Asha'}
7 {'name': 'Asha'}
8 {
  "emp_id": 7,
  "joined": "2024-06-01"
}
9 90000 85000.0`,
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      { mistake: 'Using `.dict()` / `.json()` from v1.', why: 'Deprecated in v2 (warning: PydanticDeprecatedSince20) and removed in v3.', fix: '`model_dump()` / `model_dump_json()`.' },
      { mistake: 'Confusing exclude_none with exclude_unset.', why: 'exclude_none drops explicit `None` values too — for PATCH, a client sending `"manager": null` to clear a field would be ignored.', fix: 'Use exclude_unset for PATCH semantics.' },
      { mistake: 'Trusting `model_copy(update=...)` to validate.', why: 'It skips validation, so wrong types can sneak in.', fix: 'Validate again: `Model.model_validate({**m.model_dump(), **changes})`.' },
    ],
    bestPractices: [
      'Use `model_dump(exclude_unset=True)` for partial updates.',
      'Use `model_dump(mode="json")` when you need a dict you can pass to `json.dumps` or a JSON column.',
      'Prefer `model_dump_json()` over `json.dumps(model.model_dump())` — faster and handles all types.',
    ],
    realWorld: 'A CRM’s PATCH /contacts/{id} uses `changes = payload.model_dump(exclude_unset=True)` and applies only those keys to the database row; the change is also cached in Redis as `contact.model_dump_json()`.',
    quiz: [
      { question: 'Which call returns only the fields a client actually sent?', options: ['model_dump(exclude_none=True)', 'model_dump(exclude_unset=True)', 'model_dump(exclude_defaults=True)', 'model_dump(mode="json")'], answer: 1, explanation: 'exclude_unset tracks which fields were explicitly provided.' },
      { question: 'What does `mode="json"` change?', options: ['Returns a string instead of a dict', 'Values become JSON-compatible (dates → strings) but it is still a dict', 'Adds indentation', 'Uses aliases'], answer: 1, explanation: 'model_dump(mode="json") still returns a dict; model_dump_json returns a string.' },
      { question: 'The v2 replacement for `.dict()` is…', options: ['.to_dict()', '.model_dump()', '.serialize()', '.as_dict()'], answer: 1, explanation: 'All v2 methods use the model_ prefix.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-model-config',
    moduleId: 'm06',
    groupId: 'm06-serialization',
    title: 'Model Configuration (model_config)',
    summary: 'model_config = ConfigDict(...) changes how a whole model behaves: from_attributes, extra="forbid", str_strip_whitespace, frozen, alias generators and more.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['pydantic-basemodel', 'pydantic-field'],
    related: ['pydantic-v2-features', 'sqlalchemy-models', 'pydantic-response-validation', 'configuration-management'],
    keywords: ['model_config', 'ConfigDict', 'from_attributes', 'orm_mode', 'extra forbid', 'str_strip_whitespace', 'frozen', 'alias_generator', 'validate_assignment'],
    learningObjectives: [
      'Set model-wide behaviour with model_config = ConfigDict(...)',
      'Read ORM objects with from_attributes=True',
      'Reject unknown fields with extra="forbid" and clean strings with str_strip_whitespace',
    ],
    what:
      'Every model can have a class attribute `model_config = ConfigDict(...)` with settings for the **whole model**. (In v1 this was an inner `class Config:`.) The most useful options:\n- `from_attributes=True` — read data from object attributes (ORM rows), not only dicts (v1: `orm_mode`)\n- `extra="forbid" | "ignore" | "allow"` — what to do with unknown fields (default `"ignore"`)\n- `str_strip_whitespace=True`, `str_to_lower=True`, `str_min_length=1`, `str_max_length=...` — rules for all strings\n- `frozen=True` — instances are immutable (and hashable)\n- `validate_assignment=True` — re-validate on `obj.field = value`\n- `strict=True` — no type conversion\n- `alias_generator=to_camel` + `validate_by_name=True` — camelCase JSON, snake_case Python\n- `json_schema_extra={"examples": [...]}` — extra docs',
    why: 'Some behaviour should apply to *all* fields of a model. Writing `strip_whitespace` on 15 string fields is error-prone; one config line does it. And some features — reading SQLAlchemy objects, forbidding extra keys — only exist at model level.',
    how:
      '1. `model_config` is read when the class is created and baked into the compiled validator/serializer.\n2. Subclasses inherit the config and can override keys.\n3. A shared base class (e.g. `class CamelModel(BaseModel): model_config = ...`) is a common way to apply one config to many schemas.',
    when: '`from_attributes=True` on every output schema built from ORM objects; `extra="forbid"` on input schemas where typos should fail; `str_strip_whitespace=True` on user-facing inputs; `frozen=True` for value objects and settings.',
    whenNot: '`extra="forbid"` on models parsing third-party webhooks is a bad idea — the provider adds a field and your endpoint starts failing. Use the default `"ignore"` there.',
    where: '`app/schemas/*.py` in FastAPI projects (`UserRead` with from_attributes), API clients mapping camelCase JSON, settings classes (`pydantic-settings` uses `SettingsConfigDict`).',
    explanation: [
      {
        heading: 'from_attributes: reading ORM objects',
        body: 'A SQLAlchemy row is an object with attributes (`user.email`), not a dict. With `from_attributes=True`, `UserOut.model_validate(user_row)` reads the attributes it needs and ignores others (like `hashed_password`). When you return an ORM object from an endpoint, FastAPI validates it through the response model and reads its attributes; setting `from_attributes=True` makes the same schema work in your own code too (`UserOut.model_validate(row)`).',
      },
      {
        heading: 'extra: ignore vs forbid vs allow',
        body: '- `"ignore"` (default): unknown keys are silently dropped.\n- `"forbid"`: unknown keys → `extra_forbidden` error (422 in FastAPI). Catches typos like `"emial"` and attempts to set fields such as `"is_admin"`.\n- `"allow"`: unknown keys are kept on the instance (`model_extra`).',
      },
    ],
    examples: [
      {
        id: 'model-config-demo',
        title: 'Strip, forbid extras, freeze',
        language: 'python',
        filename: 'model_config.py',
        description: 'One config line affects every string field. Note the last line: the default config silently drops the unknown "is_admin" key.',
        code: `from pydantic import BaseModel, ConfigDict, ValidationError


class SignupIn(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,   # "  asha  " -> "asha"
        str_min_length=1,            # empty strings are not allowed anywhere
        extra="forbid",              # unknown fields are an error
        frozen=True,                 # instances are read-only (and hashable)
    )

    username: str
    city: str


s = SignupIn(username="  asha  ", city=" Pune")
print(s)

for bad in [{"username": "ravi", "city": "Goa", "is_admin": True}, {"username": "   ", "city": "Goa"}]:
    try:
        SignupIn(**bad)
    except ValidationError as e:
        print(e.errors()[0]["type"], "-", e.errors()[0]["msg"])

try:
    s.username = "hacker"
except ValidationError as e:
    print(e.errors()[0]["type"], "-", e.errors()[0]["msg"])

class Default(BaseModel):
    username: str

print(Default(username="x", is_admin=True))  # default extra="ignore" drops it silently`,
        lineByLine: [
          { lines: '5-10', text: 'Four model-wide settings in one ConfigDict.' },
          { lines: '16-17', text: 'Whitespace is stripped from both fields.' },
          { lines: '19-23', text: '"is_admin" is unknown → extra_forbidden. "   " is stripped to "" and then fails str_min_length.' },
          { lines: '25-28', text: 'frozen=True: assigning raises frozen_instance.' },
          { lines: '30-33', text: 'Without config, the extra key is ignored — no error, no attribute.' },
        ],
        output: `username='asha' city='Pune'
extra_forbidden - Extra inputs are not permitted
string_too_short - String should have at least 1 character
frozen_instance - Instance is frozen
username='x'`,
        runnable: true,
        packages: ['pydantic'],
      },
      {
        id: 'model-config-from-attributes',
        title: 'from_attributes: validating an ORM-like object',
        language: 'python',
        filename: 'from_attributes.py',
        description: 'A plain class stands in for a SQLAlchemy model. Only the output schema’s fields are read — the password hash is never copied.',
        code: `from pydantic import BaseModel, ConfigDict


class UserRow:
    """Imagine this is a SQLAlchemy ORM object (attributes, not dict keys)."""
    def __init__(self, id, email, hashed_password):
        self.id = id
        self.email = email
        self.hashed_password = hashed_password


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str


row = UserRow(1, "asha@example.com", "$argon2id$...")
print(UserOut.model_validate(row))

class NoAttrs(BaseModel):
    id: int
    email: str

try:
    NoAttrs.model_validate(row)
except Exception as e:
    print(type(e).__name__, e.errors()[0]["msg"])`,
        lineByLine: [
          { lines: '4-9', text: 'An object whose data lives in attributes, like an ORM row.' },
          { lines: '12-15', text: 'from_attributes=True lets Pydantic read `row.id` and `row.email`.' },
          { lines: '19', text: 'Works; `hashed_password` is not part of UserOut, so it is not copied.' },
          { lines: '21-28', text: 'Without from_attributes, Pydantic only accepts dicts or NoAttrs instances.' },
        ],
        output: `id=1 email='asha@example.com'
ValidationError Input should be a valid dictionary or instance of NoAttrs`,
        runnable: true,
        packages: ['pydantic'],
      },
      {
        id: 'model-config-camel',
        title: 'camelCase JSON with an alias generator',
        language: 'python',
        filename: 'camel.py',
        description: 'A shared base class gives every schema camelCase aliases while Python code keeps snake_case.',
        code: `from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class UserProfile(CamelModel):
    first_name: str
    last_name: str
    is_active: bool = True


p = UserProfile(firstName="Asha", lastName="Rao")    # JS-style input
q = UserProfile(first_name="Ravi", last_name="Kumar")  # Python-style input also allowed
print(p.first_name, q.first_name)
print(p.model_dump(by_alias=True))`,
        lineByLine: [
          { lines: '6', text: 'Every field gets a camelCase alias. `populate_by_name=True` also accepts the Python names (Pydantic 2.11+ also offers the newer `validate_by_name=True`).' },
          { lines: '9-12', text: 'Schemas inherit the config just by subclassing CamelModel.' },
          { lines: '18', text: '`by_alias=True` writes camelCase keys (FastAPI response models do this by default).' },
        ],
        output: `Asha Ravi
{'firstName': 'Asha', 'lastName': 'Rao', 'isActive': True}`,
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      { mistake: 'Writing `class Config: orm_mode = True` (v1).', why: 'v2 renamed it; you get a warning and old keys may be ignored or renamed.', fix: '`model_config = ConfigDict(from_attributes=True)`.' },
      { mistake: 'Forgetting from_attributes and calling `UserOut.model_validate(orm_obj)` in your own code (services, tests, background jobs).', why: 'Without the flag Pydantic only accepts dicts → ValidationError. (FastAPI’s own response_model step is more forgiving — we verified it reads attributes even without the flag — which hides the problem until you validate manually.)', fix: 'Add `from_attributes=True` to every output schema that is built from ORM objects.' },
      { mistake: 'Using extra="forbid" on third-party payload models.', why: 'Any new field from the provider breaks your endpoint.', fix: 'Keep "ignore" for data you do not control.' },
    ],
    bestPractices: [
      'Create a project-wide base schema class holding shared config.',
      'Use extra="forbid" for your own input schemas, especially admin/sensitive ones.',
      'Use frozen=True for configuration and value objects.',
    ],
    realWorld: 'In a FastAPI + SQLAlchemy project every `*Read` schema has `from_attributes=True`, so endpoints can `return user` (an ORM object) and FastAPI converts it into JSON with only the public fields.',
    quiz: [
      { question: 'What is the v2 name for `orm_mode = True`?', options: ['orm=True', 'from_attributes=True', 'from_orm=True', 'attributes=True'], answer: 1, explanation: 'from_attributes replaced orm_mode.' },
      { question: 'Default behaviour for unknown fields?', options: ['forbid', 'ignore', 'allow', 'raise TypeError'], answer: 1, explanation: 'extra="ignore" silently drops them.' },
      { question: 'What does `frozen=True` do?', options: ['Caches validation', 'Makes instances immutable', 'Disables validation', 'Freezes the JSON Schema'], answer: 1, explanation: 'Assigning to a field raises a frozen_instance error; instances become hashable.' },
      { question: 'Where do you put model_config?', options: ['As a class attribute inside the model', 'In settings.py', 'As a parameter to Field()', 'In an inner class Config'], answer: 0, explanation: 'model_config = ConfigDict(...) is a class attribute. Inner class Config is the v1 style.' },
    ],
  },
];
