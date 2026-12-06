import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-custom-validators',
    moduleId: 'm06',
    groupId: 'm06-validators',
    title: 'Custom Validators',
    summary: 'When built-in types and constraints are not enough, write your own validation function — as a reusable Annotated type or as a method on the model.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['pydantic-field-constraints', 'python-functions'],
    related: ['pydantic-field-validators', 'pydantic-model-validators', 'python-exceptions'],
    keywords: ['custom validator', 'AfterValidator', 'BeforeValidator', 'WrapValidator', 'PlainValidator', 'ValueError', 'Annotated'],
    learningObjectives: [
      'List the four ways to add custom validation in Pydantic v2',
      'Write AfterValidator and BeforeValidator functions',
      'Raise ValueError with a good message to signal invalid data',
    ],
    what:
      'A **custom validator** is a normal Python function that receives a value, checks (and optionally transforms) it, and either **returns** the value or **raises `ValueError`**. Pydantic v2 lets you attach such functions in two styles:\n- **Annotated validators** (reusable types): `AfterValidator`, `BeforeValidator`, `WrapValidator`, `PlainValidator`.\n- **Decorator validators** (methods on a model): `@field_validator` for one or more fields, `@model_validator` for the whole model.',
    why: 'Some rules cannot be written as `gt`/`max_length`/`pattern`: "must be even", "must not be a disposable email domain", "accept a comma-separated string as a list". Custom validators let you express any rule while keeping it *inside* the schema, so FastAPI still returns a neat 422 error.',
    how:
      '- **Before** validators run on the *raw* input, before type conversion — good for cleaning/reshaping (e.g. split `"a, b"` into a list).\n- **After** validators run on the already-converted value — good for checks on a correctly typed value (it is definitely an `int` now).\n- **Wrap** validators receive the value *and* a `handler` to call the inner validation themselves (advanced: try/fallback logic).\n- **Plain** validators replace Pydantic’s own validation completely.\n\nIf your function raises `ValueError` (or `AssertionError`), Pydantic wraps it into a `value_error` entry in the `ValidationError`, prefixed with "Value error, ".',
    when: 'Use custom validators for rules that built-ins cannot express. Prefer the Annotated style when the rule belongs to a *type* used in many models; use decorators when the rule is specific to one model.',
    whenNot: 'Do not use validators for checks that need I/O (database lookups, HTTP calls) — validators should be fast and pure. Do those checks in your endpoint, service or a dependency. And do not re-implement built-ins (`gt=0` is better than a custom "positive" validator).',
    where: 'Normalising input (lowercasing emails, splitting CSV strings), domain rules (even team sizes, valid IFSC/IBAN checksums), parsing unusual formats from legacy clients.',
    explanation: [
      {
        heading: 'Choosing the style',
        body: '- Rule on **one value**, reused in many places → `Annotated[int, AfterValidator(fn)]`\n- Rule on **one field** of **one model** → `@field_validator("field")`\n- Rule that compares **several fields** → `@model_validator(mode="after")`',
      },
      {
        heading: 'Raise the right exception',
        body: 'Raise `ValueError("must be an even number")`. Do **not** raise `ValidationError` yourself, and do not raise `TypeError` (it is not converted into a validation error and will crash with a 500 in FastAPI).',
      },
    ],
    examples: [
      {
        id: 'annotated-validators-demo',
        title: 'Reusable Annotated validators',
        language: 'python',
        filename: 'annotated_validators.py',
        description: '`EvenInt` checks after conversion; `CsvList` reshapes raw input before list validation.',
        code: `from typing import Annotated

from pydantic import AfterValidator, BaseModel, BeforeValidator, ValidationError


def must_be_even(value: int) -> int:
    if value % 2 != 0:
        raise ValueError("must be an even number")
    return value


def split_commas(value):
    # Accept "a, b, c" as well as ["a", "b", "c"]
    if isinstance(value, str):
        return [part.strip() for part in value.split(",") if part.strip()]
    return value


EvenInt = Annotated[int, AfterValidator(must_be_even)]
CsvList = Annotated[list[str], BeforeValidator(split_commas)]


class TeamConfig(BaseModel):
    team_size: EvenInt
    members: CsvList


print(TeamConfig(team_size="4", members="asha, ravi , meera"))
print(TeamConfig(team_size=2, members=["x", "y"]))

try:
    TeamConfig(team_size=3, members="solo")
except ValidationError as e:
    print(e)`,
        lineByLine: [
          { lines: '6-9', text: 'A plain function: check, then return the value. Raising ValueError marks it invalid.' },
          { lines: '12-16', text: 'A "before" function receives raw input (could be a string or a list) and reshapes it.' },
          { lines: '19', text: 'After: "4" is first converted to 4, then checked for evenness.' },
          { lines: '20', text: 'Before: the string is split into a list, then validated as list[str].' },
          { lines: '28', text: 'Both forms of input work.' },
          { lines: '31-34', text: '3 is odd → a value_error with our message.' },
        ],
        output: `team_size=4 members=['asha', 'ravi', 'meera']
team_size=2 members=['x', 'y']
1 validation error for TeamConfig
team_size
  Value error, must be an even number [type=value_error, input_value=3, input_type=int]
    For further information visit https://errors.pydantic.dev/2.14/v/value_error`,
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      { mistake: 'Forgetting to `return` the value from the validator.', why: 'The function returns None, so the field silently becomes None (or fails type checks).', fix: 'Always return the (possibly transformed) value.' },
      { mistake: 'Raising TypeError or a custom exception.', why: 'Only ValueError/AssertionError (and PydanticCustomError) become validation errors; others propagate as crashes.', fix: 'Raise ValueError with a clear message.' },
      { mistake: 'Querying the database inside a validator.', why: 'Validators run synchronously, possibly many times, and cannot use your request’s DB session.', fix: 'Do uniqueness checks in the endpoint/service layer.' },
    ],
    bestPractices: [
      'Keep validators small, fast and side-effect free.',
      'Write messages for humans: "must be an even number", not "invalid".',
      'Group reusable Annotated types in one module (e.g. `app/schemas/types.py`).',
    ],
    realWorld: 'A payroll API defines `IFSCCode = Annotated[str, AfterValidator(check_ifsc)]` once and uses it in employee, vendor and refund models. Bank codes are validated identically everywhere.',
    quiz: [
      { question: 'Which validator runs on the raw input before type conversion?', options: ['AfterValidator', 'BeforeValidator', 'Both', 'Neither'], answer: 1, explanation: 'Before validators see the value exactly as it arrived.' },
      { question: 'What should a validator do to reject a value?', options: ['return None', 'raise ValueError("…")', 'print an error', 'raise TypeError'], answer: 1, explanation: 'ValueError is converted into a validation error with your message.' },
      { question: 'Best place for a "username must be unique in the database" check?', options: ['A field_validator', 'An AfterValidator', 'The endpoint/service, using the DB session', 'A Literal type'], answer: 2, explanation: 'Validators should not do I/O; uniqueness needs the database.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-field-validators',
    moduleId: 'm06',
    groupId: 'm06-validators',
    title: 'Field Validators (@field_validator)',
    summary: 'A @field_validator method checks or transforms one or more fields of a model, in "after" (default), "before", "wrap" or "plain" mode.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['pydantic-custom-validators', 'python-decorators'],
    related: ['pydantic-model-validators', 'pydantic-string-validation', 'pydantic-v2-features'],
    keywords: ['field_validator', 'mode before', 'mode after', 'classmethod', 'validator v1', 'ValidationInfo'],
    learningObjectives: [
      'Write a @field_validator with the correct decorator order',
      'Explain the difference between mode="before" and mode="after"',
      'Use a validator to transform (normalise) a value',
    ],
    what:
      '`@field_validator("field_name", mode=...)` turns a **class method** of your model into a validator for that field (you may list several field names). It replaces v1’s `@validator`.',
    why: 'It keeps a model’s field-specific rules right next to the fields, where they are easy to find, and gives you access to the class (`cls`) and extra info (`info.data` = fields validated so far).',
    how:
      '1. Decorate with `@field_validator("password")` **and then** `@classmethod` (field_validator on top).\n2. The method receives `cls` and the value `v` (plus optionally `info: ValidationInfo`).\n3. **mode="after"** (default): runs after Pydantic converted the value to the field’s type. You get a real `str`/`int`.\n4. **mode="before"**: runs before conversion with the raw input — any type may arrive.\n5. Return the value (possibly modified) or raise `ValueError`.\n\nOrder when both exist: *before* validators → type conversion & constraints → *after* validators.',
    when: 'Password strength, normalising (lower-case usernames), accepting alternative input formats (comma-separated strings), checks that depend on earlier fields via `info.data`.',
    whenNot: 'If the rule compares fields with each other, a `@model_validator(mode="after")` is clearer — in a field validator, later fields are not yet available in `info.data`.',
    where: 'User schemas (username/password rules), settings classes (parsing lists from env vars), legacy-client compatibility layers.',
    explanation: [
      {
        heading: 'Decorator order matters',
        body: '```python\n@field_validator("username")\n@classmethod\ndef check(cls, v: str) -> str: ...\n```\n\n`@classmethod` goes **below** `@field_validator`. (If you leave `@classmethod` out entirely Pydantic adds it for you, but if you put it *above* `@field_validator` the validator is silently ignored.)',
      },
      {
        heading: 'Validating several fields with one method',
        body: '`@field_validator("first_name", "last_name")` runs the same method for both fields. `@field_validator("*")` runs for every field.',
      },
      {
        heading: 'Accessing other fields: info.data',
        body: 'Add a second parameter `info: ValidationInfo`. `info.data` is a dict of the fields that were **already** validated (fields are validated in declaration order). For cross-field rules, a model validator is usually better.',
      },
    ],
    examples: [
      {
        id: 'field-validator-demo',
        title: 'Username, password and tags',
        language: 'python',
        filename: 'field_validators.py',
        description: 'An after-validator that transforms (lower-cases), an after-validator that only checks, and a before-validator that reshapes raw input.',
        code: `from pydantic import BaseModel, ValidationError, field_validator


class Account(BaseModel):
    username: str
    password: str
    tags: list[str] = []

    @field_validator("username")
    @classmethod
    def username_alphanumeric(cls, v: str) -> str:
        if not v.isalnum():
            raise ValueError("must contain only letters and digits")
        return v.lower()  # validators can also TRANSFORM the value

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 8 or not any(ch.isdigit() for ch in v):
            raise ValueError("must be 8+ characters and contain a digit")
        return v

    @field_validator("tags", mode="before")
    @classmethod
    def split_tags(cls, v):
        # runs BEFORE type checking: raw input may still be a string
        if isinstance(v, str):
            return v.split(",")
        return v


print(Account(username="Asha99", password="hunter2024", tags="a,b"))

try:
    Account(username="asha!", password="short")
except ValidationError as e:
    for err in e.errors():
        print(err["loc"][0], "->", err["msg"])`,
        lineByLine: [
          { lines: '9-14', text: 'After-mode (default): `v` is already a str. Reject non-alphanumeric names, then return the lower-cased value.' },
          { lines: '16-21', text: 'A pure check: return the value unchanged if it passes.' },
          { lines: '23-29', text: 'Before-mode: the raw input may be "a,b" (a string), which would fail list[str] — so split it first.' },
          { lines: '32', text: '"Asha99" is stored as "asha99"; "a,b" becomes ["a", "b"].' },
          { lines: '34-38', text: 'Both validators fail; messages are prefixed with "Value error, ".' },
        ],
        output: `username='asha99' password='hunter2024' tags=['a', 'b']
username -> Value error, must contain only letters and digits
password -> Value error, must be 8+ characters and contain a digit`,
        runnable: true,
        packages: ['pydantic'],
      },
      {
        id: 'field-validator-order',
        title: 'Seeing before vs after in action',
        language: 'python',
        filename: 'validator_order.py',
        description: 'Print statements reveal the order and the type of the value each validator receives.',
        code: `from pydantic import BaseModel, field_validator


class Demo(BaseModel):
    value: int

    @field_validator("value", mode="before")
    @classmethod
    def before(cls, v):
        print(f"before: got {v!r} ({type(v).__name__})")
        return v

    @field_validator("value", mode="after")
    @classmethod
    def after(cls, v):
        print(f"after:  got {v!r} ({type(v).__name__})")
        return v * 10


print(Demo(value="7"))`,
        lineByLine: [
          { lines: '7-11', text: 'Receives the raw string "7".' },
          { lines: '13-17', text: 'Receives the converted int 7 and transforms it to 70.' },
        ],
        executionSteps: [
          'Demo(value="7") is called.',
          'The before-validator runs with the raw str "7".',
          'Pydantic converts "7" to the int 7 (the int type check).',
          'The after-validator runs with 7 and returns 70.',
          'The model is created with value=70.',
        ],
        output: `before: got '7' (str)
after:  got 7 (int)
value=70`,
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      { mistake: 'Putting `@classmethod` above `@field_validator`.', why: 'The decorators are applied in the wrong order and — verified with Pydantic 2.14 — the validator is silently never registered: no error, it just never runs.', fix: '`@field_validator(...)` first (top), then `@classmethod`. Write a quick test that invalid input really fails.' },
      { mistake: 'Assuming the value is already typed in mode="before".', why: 'Before validators get raw input, e.g. a str or None.', fix: 'Check `isinstance` and return unknown types unchanged so normal validation reports them.' },
      { mistake: 'Using v1 `@validator("x", pre=True)`.', why: 'Deprecated in v2.', fix: '`@field_validator("x", mode="before")`.' },
    ],
    bestPractices: [
      'Default to after-mode; use before-mode only for reshaping raw input.',
      'Name validators after the rule (`password_strength`), not `validate1`.',
      'Prefer Annotated validators when the same rule appears in several models.',
    ],
    realWorld: 'A legacy mobile app sends `"tags": "sale,summer"` as one string while the new web app sends a JSON list. A single `mode="before"` validator lets the API accept both while storing a clean list.',
    quiz: [
      { question: 'In mode="after", what does the validator receive for `value: int` when the input is "7"?', options: ['"7" (str)', '7 (int)', 'None', 'The whole model'], answer: 1, explanation: 'After-validators run after type conversion.' },
      { question: 'What is the v2 replacement for `@validator("x", pre=True)`?', options: ['@field_validator("x", mode="before")', '@model_validator(mode="before")', '@validator("x", mode="pre")', '@before_validator("x")'], answer: 0, explanation: 'pre=True became mode="before".' },
      { question: 'What happens if a field validator returns a different value?', options: ['Error', 'The new value is stored in the model', 'It is ignored', 'Both values are kept'], answer: 1, explanation: 'Validators can transform; the returned value is what ends up in the field.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-model-validators',
    moduleId: 'm06',
    groupId: 'm06-validators',
    title: 'Model Validators (@model_validator)',
    summary: 'A @model_validator checks the whole model at once — perfect for rules involving several fields, like "passwords match" or "end date after start date".',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['pydantic-field-validators'],
    related: ['pydantic-custom-validators', 'pydantic-request-validation', 'validation-errors'],
    keywords: ['model_validator', 'cross-field validation', 'root_validator', 'mode after', 'mode before', 'Self'],
    learningObjectives: [
      'Write an after-mode model validator that compares fields',
      'Write a before-mode model validator that pre-processes the raw input',
      'Understand how model-level errors appear (empty location)',
    ],
    what:
      '`@model_validator(mode="after" | "before" | "wrap")` registers a validator for the **whole model** rather than one field. It replaces v1’s `@root_validator`.',
    why: 'Many business rules involve more than one field: a booking’s `check_out` must be after `check_in`, `password` must equal `confirm_password`, either `email` or `phone` must be given. Field validators cannot see later fields reliably; a model validator sees everything.',
    how:
      '- **mode="after"**: an *instance method* (`def check(self)`) that runs after all fields are validated. Use `self.field` and **return `self`**.\n- **mode="before"**: a *classmethod* that receives the raw input (usually a dict, but could be anything) before any field validation, and returns the (possibly modified) data.\n- **mode="wrap"**: receives the data and a handler; advanced.\n\nIf it raises `ValueError`, the error’s location is the model itself (an empty `loc` in Pydantic; in a FastAPI 422 it is just `["body"]`).',
    when: 'Cross-field rules; conditional requirements ("if payment_method is card then card_number is required"); reshaping a whole legacy payload before field validation.',
    whenNot: 'Single-field rules belong in constraints or field validators — they give more precise error locations.',
    where: 'Booking/travel APIs (date ranges), signup (password confirmation), payments (amount vs currency rules), ML inputs ("min_value <= max_value").',
    explanation: [
      {
        heading: 'Order of everything',
        body: '1. model *before* validators (raw dict)\n2. for each field: field *before* validators → type conversion + constraints → field *after* validators\n3. model *after* validators (complete, typed instance)\n\nIf any field fails in step 2, the after-mode model validator does **not** run (there is no complete model to check).',
      },
      {
        heading: 'Return self!',
        body: 'An after-mode model validator must `return self`. Forgetting it is the most common bug (Pydantic warns, and in future versions it will be an error).',
      },
    ],
    examples: [
      {
        id: 'model-validator-demo',
        title: 'Bookings and password confirmation',
        language: 'python',
        filename: 'model_validators.py',
        description: 'Two after-mode rules that compare fields, and one before-mode validator that cleans the raw dict.',
        code: `from datetime import date

from pydantic import BaseModel, ValidationError, model_validator


class Booking(BaseModel):
    check_in: date
    check_out: date
    guests: int
    rooms: int

    @model_validator(mode="after")
    def check_dates_and_capacity(self):
        if self.check_out <= self.check_in:
            raise ValueError("check_out must be after check_in")
        if self.guests > self.rooms * 4:
            raise ValueError("max 4 guests per room")
        return self


class Signup(BaseModel):
    password: str
    confirm_password: str

    @model_validator(mode="before")
    @classmethod
    def strip_strings(cls, data):
        # Runs on the RAW input (usually a dict) before any field is validated
        if isinstance(data, dict):
            data = {k: v.strip() if isinstance(v, str) else v for k, v in data.items()}
        return data

    @model_validator(mode="after")
    def passwords_match(self):
        if self.password != self.confirm_password:
            raise ValueError("passwords do not match")
        return self


print(Booking(check_in="2026-05-01", check_out="2026-05-03", guests=3, rooms=1))
print(Signup(password=" secret123 ", confirm_password="secret123"))

for bad in [
    dict(check_in="2026-05-03", check_out="2026-05-01", guests=2, rooms=1),
    dict(check_in="2026-05-01", check_out="2026-05-02", guests=9, rooms=2),
]:
    try:
        Booking(**bad)
    except ValidationError as e:
        print(e.errors()[0]["msg"])

try:
    Signup(password="secret123", confirm_password="secret124")
except ValidationError as e:
    print(e)`,
        lineByLine: [
          { lines: '12-18', text: 'After-mode: a normal method using `self`. All fields are already valid dates/ints. Must return self.' },
          { lines: '25-31', text: 'Before-mode: a classmethod receiving raw data. It strips whitespace from every string value, then returns the cleaned dict.' },
          { lines: '33-37', text: 'Compares two fields — impossible with a single field validator.' },
          { lines: '41', text: '" secret123 " is stripped to "secret123" by the before-validator, so the passwords match.' },
          { lines: '43-50', text: 'Each bad booking breaks a different rule.' },
          { lines: '52-55', text: 'The model-level error has no field name line — it belongs to the whole model.' },
        ],
        output: `check_in=datetime.date(2026, 5, 1) check_out=datetime.date(2026, 5, 3) guests=3 rooms=1
password='secret123' confirm_password='secret123'
Value error, check_out must be after check_in
Value error, max 4 guests per room
1 validation error for Signup
  Value error, passwords do not match [type=value_error, input_value={'password': 'secret123',..._password': 'secret124'}, input_type=dict]
    For further information visit https://errors.pydantic.dev/2.14/v/value_error`,
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      { mistake: 'Forgetting `return self` in an after-mode model validator.', why: 'Pydantic expects the instance back; returning None is deprecated and confusing.', fix: 'End every after-validator with `return self`.' },
      { mistake: 'Assuming `data` is always a dict in mode="before".', why: 'Input may be a model instance, an ORM object or something invalid.', fix: 'Check `isinstance(data, dict)` and return other inputs unchanged.' },
      { mistake: 'Using `@root_validator` from v1.', why: 'Deprecated in v2.', fix: 'Use `@model_validator(mode="before"/"after")`.' },
    ],
    bestPractices: [
      'Use after-mode for business rules (you get typed fields); before-mode only for reshaping input.',
      'Keep one rule per validator, or clearly separated `if` blocks with specific messages.',
      'Remember a model-level error has no field location — make the message name the fields involved.',
    ],
    realWorld: 'A hotel booking API rejects `check_out <= check_in` and more than 4 guests per room in a single model validator. The frontend shows "check_out must be after check_in" next to the date picker.',
    quiz: [
      { question: 'What must an after-mode model validator return?', options: ['None', 'True', 'self', 'A dict'], answer: 2, explanation: 'It returns the (possibly modified) model instance.' },
      { question: 'What does a before-mode model validator receive?', options: ['The finished model', 'The raw input data', 'Only the first field', 'The JSON Schema'], answer: 1, explanation: 'It runs before any field validation on the raw input.' },
      { question: 'If a field fails validation, does the after-mode model validator run?', options: ['Yes, always', 'No', 'Only in strict mode', 'Only in FastAPI'], answer: 1, explanation: 'There is no complete model to check, so it is skipped.' },
    ],
    challenge: {
      title: 'Price range filter',
      description: 'Create `PriceFilter(min_price: float ≥ 0, max_price: float ≥ 0)` that rejects min_price > max_price with the message "min_price must be <= max_price".',
      hints: ['Use Field(ge=0) for both.', 'Use @model_validator(mode="after") and return self.'],
      solution: `from pydantic import BaseModel, Field, model_validator


class PriceFilter(BaseModel):
    min_price: float = Field(ge=0)
    max_price: float = Field(ge=0)

    @model_validator(mode="after")
    def check_range(self):
        if self.min_price > self.max_price:
            raise ValueError("min_price must be <= max_price")
        return self


print(PriceFilter(min_price=10, max_price=50))
PriceFilter(min_price=60, max_price=50)  # raises ValidationError`,
    },
  },
];
