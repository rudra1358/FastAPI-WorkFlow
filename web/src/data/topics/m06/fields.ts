import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-field',
    moduleId: 'm06',
    groupId: 'm06-fields',
    title: 'Field()',
    summary: 'Field() attaches extra information to a model field: defaults, default factories, aliases, descriptions, examples and validation constraints.',
    kind: 'tool',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['pydantic-basemodel', 'pydantic-required-optional'],
    related: ['pydantic-field-constraints', 'pydantic-model-dump', 'pydantic-model-config', 'automatic-docs'],
    keywords: ['Field', 'default_factory', 'alias', 'description', 'examples', 'metadata', 'json schema'],
    learningObjectives: [
      'Use Field() to set defaults and default factories',
      'Add aliases, descriptions and examples that appear in the docs',
      'Know that Field() is also where constraints live',
    ],
    what:
      '`Field()` is a function from Pydantic that you use as the *default value* of a field (or inside `Annotated[...]`) to give that field extra settings:\n- `default=` / `default_factory=` — the default value, or a function that creates it\n- `alias=` — a different name in the input/output JSON (e.g. `ownerEmail`)\n- `description=`, `title=`, `examples=` — documentation shown in Swagger UI\n- constraints — `gt`, `ge`, `lt`, `le`, `min_length`, `max_length`, `pattern`, `multiple_of`…',
    why: 'Type hints say *what type* a field is. `Field()` says everything else: what it is for, how it is named in JSON, how it gets its default and which values are acceptable. All of this flows into validation **and** the OpenAPI docs.',
    how:
      '1. `priority: int = Field(default=3, ge=1, le=5)` — Pydantic stores these settings as the field’s metadata (`FieldInfo`).\n2. During validation, defaults/aliases decide how the input is read, and constraints are checked after the type conversion.\n3. When generating the JSON Schema, `description`, `examples`, `minimum`/`maximum` etc. are written into the schema that FastAPI shows at `/docs`.',
    when: 'Whenever a field needs more than a type and a plain default: dynamic defaults (ids, timestamps), different JSON names, documentation, or constraints.',
    whenNot: 'For a field with only a type and a simple default (`bio: str = ""`), `Field` is unnecessary noise.',
    where: 'API schemas (descriptions/examples for docs), models mapping camelCase JSON from JavaScript clients (`alias`), timestamps (`default_factory`).',
    explanation: [
      {
        heading: 'default vs default_factory',
        body: '`default=` is evaluated **once** when the class is defined. For values that must be fresh per instance (current time, new UUID, new list) use `default_factory=` with a function: `created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))`.',
      },
      {
        heading: 'Two ways to write it',
        body: '```python\npriority: int = Field(default=3, ge=1, le=5)            # as the default\npriority: Annotated[int, Field(ge=1, le=5)] = 3          # inside Annotated\n```\n\nBoth work. The `Annotated` style lets you build reusable types (see *Field Constraints*) and is the style FastAPI recommends for parameters.',
      },
      {
        heading: 'Aliases',
        body: '`owner_email: str = Field(alias="ownerEmail")` → input must use `ownerEmail`; in Python you use `owner_email`. Output uses the Python name unless you call `model_dump(by_alias=True)` (FastAPI response models use aliases by default). For whole models, use an `alias_generator` in `model_config` (see Model Configuration).',
      },
    ],
    examples: [
      {
        id: 'field-demo',
        title: 'Field() in action',
        language: 'python',
        filename: 'field_demo.py',
        description: 'Default factories, an alias, a constraint and documentation metadata — and how they show up in the JSON Schema.',
        code: `from datetime import datetime, timezone
from uuid import uuid4

from pydantic import BaseModel, Field


class Ticket(BaseModel):
    id: str = Field(default_factory=lambda: uuid4().hex[:8])
    title: str = Field(description="Short summary of the problem", examples=["Login fails"])
    priority: int = Field(default=3, ge=1, le=5)
    tags: list[str] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    owner_email: str = Field(alias="ownerEmail")


t = Ticket(title="Login fails", ownerEmail="ops@example.com")
print(t.title, t.priority, t.tags, t.owner_email)
print(len(t.id), type(t.created_at).__name__)
print(t.model_dump(by_alias=True, exclude={"id", "created_at"}))
print(Ticket.model_json_schema()["properties"]["priority"])`,
        lineByLine: [
          { lines: '8', text: 'A fresh random 8-character id for every ticket (default_factory runs per instance).' },
          { lines: '9', text: 'Required field with documentation that appears in Swagger UI.' },
          { lines: '10', text: 'Optional with default 3, but must be between 1 and 5.' },
          { lines: '12', text: 'The timestamp is taken when the instance is created, not when the class is defined.' },
          { lines: '13', text: 'Input JSON uses `ownerEmail`; Python code uses `owner_email`.' },
          { lines: '19', text: '`by_alias=True` writes the alias back out.' },
          { lines: '20', text: 'The constraints became `minimum`/`maximum` in the JSON Schema.' },
        ],
        output: `Login fails 3 [] ops@example.com
8 datetime
{'title': 'Login fails', 'priority': 3, 'tags': [], 'ownerEmail': 'ops@example.com'}
{'default': 3, 'maximum': 5, 'minimum': 1, 'title': 'Priority', 'type': 'integer'}`,
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      { mistake: '`created_at: datetime = datetime.now()`', why: 'Evaluated once at import time — every object gets the same timestamp.', fix: 'Use `Field(default_factory=...)`.' },
      { mistake: 'Passing the Python name when an alias is set: `Ticket(owner_email=...)`.', why: 'By default only the alias is accepted for input → `missing` error for ownerEmail.', fix: 'Use the alias, or enable `validate_by_name=True` (older name: `populate_by_name=True`) in model_config.' },
      { mistake: 'Using `Field(...)` with `...` everywhere to mean required.', why: 'It works but is old style and noisy.', fix: 'Simply leave out the default; a field without a default is required.' },
    ],
    bestPractices: [
      'Add `description` and `examples` to public API schemas — your docs become self-explanatory.',
      'Use `default_factory` for anything time-, random- or mutable-based.',
      'Prefer one `alias_generator` over many per-field aliases when the whole API uses camelCase.',
    ],
    realWorld: 'A ticketing system’s React frontend sends camelCase JSON. The backend models use snake_case Python names with aliases, generate ids and timestamps server-side with `default_factory`, and every field has a description so the support team can read the API docs without asking developers.',
    quiz: [
      { question: 'Why use `default_factory=list` instead of `default=[]` for clarity and safety?', options: ['It is faster', 'It makes it explicit a new list is created per instance', 'It is required by FastAPI', 'Lists cannot be defaults'], answer: 1, explanation: 'Pydantic copies `[]` anyway, but `default_factory` makes the intent explicit and is required for non-copyable things like timestamps.' },
      { question: 'With `Field(alias="ownerEmail")`, which key must the input use by default?', options: ['owner_email', 'ownerEmail', 'either', 'OwnerEmail'], answer: 1, explanation: 'Input validation uses the alias unless validate_by_name/populate_by_name is enabled.' },
      { question: 'Where do `description` and `examples` show up?', options: ['Only in error messages', 'In the JSON Schema / OpenAPI docs (Swagger UI)', 'In the database', 'Nowhere'], answer: 1, explanation: 'They are documentation metadata written into the generated schema.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-field-constraints',
    moduleId: 'm06',
    groupId: 'm06-fields',
    title: 'Field Constraints',
    summary: 'Constraints like gt, le, min_length, max_length and pattern add rules on top of the type — and can be bundled into reusable Annotated types.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 18,
    prerequisites: ['pydantic-field'],
    related: ['pydantic-string-validation', 'pydantic-number-validation', 'parameter-validation', 'pydantic-custom-validators'],
    keywords: ['constraints', 'gt', 'ge', 'lt', 'le', 'min_length', 'max_length', 'pattern', 'Annotated', 'reusable types'],
    learningObjectives: [
      'Apply the main constraints for numbers, strings and lists',
      'Create reusable constrained types with Annotated',
      'Read constraint error types (greater_than_equal, string_too_short, too_long…)',
    ],
    what:
      'A **constraint** is an extra rule a value must satisfy *after* it has the right type. Pydantic’s built-in constraints:\n- Numbers: `gt` (>), `ge` (≥), `lt` (<), `le` (≤), `multiple_of`\n- Strings: `min_length`, `max_length`, `pattern` (regular expression)\n- Lists/sets/dicts: `min_length`, `max_length` (number of items)\n- Decimals: `max_digits`, `decimal_places`',
    why: 'Most real rules are not about type: an age is an int **between 13 and 120**, a username is a string of **3–20 lowercase letters/digits**. Built-in constraints express these rules in one line, run in fast Rust code, and appear in the OpenAPI docs (`minimum`, `maxLength`, `pattern`).',
    how:
      '1. Pydantic first converts the value to the declared type.\n2. Then it checks each constraint in the field’s metadata.\n3. Every failure produces an error with a specific `type` (e.g. `greater_than_equal`, `string_too_short`, `string_pattern_mismatch`, `too_long`) and a `ctx` dict with the limit.\n4. All errors for all fields are collected into one `ValidationError`.',
    when: 'Whenever a field has a valid range, a length limit or a format. Always put a `max_length` on free-text fields exposed to the internet.',
    whenNot: 'Rules that depend on several fields, or need a database lookup ("username not taken"), cannot be constraints — use a model validator or check it in your endpoint/service.',
    where: 'Signup forms, pagination (`limit: int = Field(le=100)`), ML inputs (`sepal_length: float = Field(gt=0, lt=10)`).',
    explanation: [
      {
        heading: 'Reusable constrained types with Annotated',
        body: '`Annotated[T, metadata]` attaches metadata to a type. Pydantic reads `Field(...)` inside it:\n\n```python\nUsername = Annotated[str, Field(min_length=3, max_length=20, pattern=r"^[a-z0-9_]+$")]\nPercentage = Annotated[float, Field(ge=0, le=100)]\n```\n\nNow `username: Username` in any model gets all three rules. Define such types once (e.g. in `app/schemas/types.py`) and reuse them everywhere.',
      },
      {
        heading: 'Same constraints in FastAPI parameters',
        body: 'Query, Path, Header and Body parameters accept the same constraint names: `limit: Annotated[int, Query(ge=1, le=100)] = 10`. It is the same Pydantic machinery underneath.',
      },
    ],
    examples: [
      {
        id: 'constraints-demo',
        title: 'Constraints and reusable types',
        language: 'python',
        filename: 'constraints.py',
        description: 'Two reusable Annotated types and several inline constraints. The bad input breaks four rules at once.',
        code: `from typing import Annotated

from pydantic import BaseModel, Field, ValidationError

# Reusable constrained types
Username = Annotated[str, Field(min_length=3, max_length=20, pattern=r"^[a-z0-9_]+$")]
Percentage = Annotated[float, Field(ge=0, le=100)]


class Signup(BaseModel):
    username: Username
    age: int = Field(ge=13, lt=120)
    tags: list[str] = Field(default=[], max_length=3)
    completion: Percentage = 0


print(Signup(username="asha_99", age=21, tags=["a", "b"], completion=55.5))

try:
    Signup(username="A!", age=10, tags=["a", "b", "c", "d"], completion=120)
except ValidationError as e:
    for err in e.errors():
        print(err["loc"], err["type"], "-", err["msg"])`,
        lineByLine: [
          { lines: '6', text: 'A username type: 3–20 characters, only lowercase letters, digits and underscore.' },
          { lines: '7', text: 'A percentage type: 0 ≤ value ≤ 100.' },
          { lines: '12', text: 'Inline constraints: 13 ≤ age < 120.' },
          { lines: '13', text: 'On a list, `max_length` limits the number of items.' },
          { lines: '22-23', text: '`e.errors()` returns a list of dicts — the same data FastAPI puts in the 422 body.' },
        ],
        output: `username='asha_99' age=21 tags=['a', 'b'] completion=55.5
('username',) string_too_short - String should have at least 3 characters
('age',) greater_than_equal - Input should be greater than or equal to 13
('tags',) too_long - List should have at most 3 items after validation, not 4
('completion',) less_than_equal - Input should be less than or equal to 100`,
        outputNote: '"A!" breaks both the length and the pattern rule, but Pydantic reports only the first failing constraint per field (length is checked first).',
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      { mistake: 'Confusing `gt` with `ge`.', why: '`gt=0` rejects 0; `ge=0` accepts it.', fix: 'Read them as "greater than" vs "greater than or equal".' },
      { mistake: 'Writing the regex without `^` and `$`.', why: 'Pydantic’s `pattern` searches anywhere in the string, so `[a-z]+` also matches "ABCxyz!".', fix: 'Anchor patterns: `^[a-z]+$`.' },
      { mistake: 'Leaving free-text fields without max_length.', why: 'Someone can post a 50 MB string and waste memory/storage.', fix: 'Always cap user-provided strings and lists.' },
    ],
    bestPractices: [
      'Create a small library of Annotated types (Username, PositiveMoney, Percentage) and reuse it.',
      'Prefer built-in constraints over custom validators — faster and documented automatically.',
      'Use raw strings (`r"..."`) for regex patterns.',
    ],
    realWorld: 'A survey platform defines `Rating = Annotated[int, Field(ge=1, le=5)]` and `Comment = Annotated[str, Field(max_length=2000)]` once and uses them in 40 question models. Changing the comment limit is a one-line change.',
    quiz: [
      { question: 'Which constraint rejects 0 but accepts 0.01?', options: ['ge=0', 'gt=0', 'le=0', 'multiple_of=0'], answer: 1, explanation: 'gt means strictly greater than.' },
      { question: 'What does `max_length=3` mean on a `list[str]` field?', options: ['Each string max 3 chars', 'At most 3 items', 'At least 3 items', 'Nothing — only for strings'], answer: 1, explanation: 'On collections, length constraints count items.' },
      { question: 'Why define `Username = Annotated[str, Field(...)]`?', options: ['It is faster', 'To reuse the same rules in many models', 'Annotated is required for strings', 'To make the field optional'], answer: 1, explanation: 'Annotated types bundle a type and its rules into a reusable name.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-string-validation',
    moduleId: 'm06',
    groupId: 'm06-fields',
    title: 'String Validation',
    summary: 'Validate and normalise text: length limits, regex patterns, whitespace stripping, case conversion, fixed choices, emails and URLs.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['pydantic-field-constraints'],
    related: ['pydantic-number-validation', 'pydantic-field-validators', 'pydantic-model-config'],
    keywords: ['string', 'StringConstraints', 'pattern', 'regex', 'strip_whitespace', 'to_lower', 'EmailStr', 'HttpUrl', 'Literal'],
    learningObjectives: [
      'Limit string length and format with min_length / max_length / pattern',
      'Normalise strings with StringConstraints (strip, upper/lower)',
      'Validate emails and URLs with EmailStr and AnyHttpUrl',
    ],
    what:
      'String validation checks that text has an acceptable length and format, and optionally **normalises** it (removes surrounding spaces, changes case) so that equivalent inputs are stored the same way.',
    why: 'Text is the most common input and the most abused: empty names, 10 000-character usernames, " IN " vs "in" for a country code, emails without an @. Normalising also prevents duplicates like "Asha@Example.com" and "asha@example.com" being treated as different.',
    how:
      'Tools available:\n- `Field(min_length=, max_length=, pattern=)` — length and regex.\n- `StringConstraints(strip_whitespace=True, to_upper=True, to_lower=True, min_length=, max_length=, pattern=)` used inside `Annotated` — transformations **and** checks in one place (transformations run first).\n- `Literal["free", "pro"]` — a fixed set of allowed strings.\n- `EmailStr` (needs `pip install "pydantic[email]"`), `AnyHttpUrl` / `HttpUrl` — formats that are hard to regex correctly.\n- `model_config = ConfigDict(str_strip_whitespace=True)` — strip every string field of a model.',
    when: 'For usernames, slugs, codes (country, currency), emails, URLs, phone numbers and any free text.',
    whenNot: 'Do not try to validate names with strict regexes ("only A–Z") — real names contain accents, apostrophes and spaces. Just limit the length.',
    where: 'Account signup, product slugs in URLs, ISO codes (`"IN"`, `"USD"`), webhook URLs.',
    explanation: [
      {
        heading: 'Field() vs StringConstraints',
        body: '`Field(min_length=..., max_length=..., pattern=...)` only **checks**. `StringConstraints(...)` inside `Annotated` can also **transform** (`strip_whitespace`, `to_upper`, `to_lower`) before checking. Use StringConstraints to build reusable string types like `CountryCode` or `Slug`.',
      },
      {
        heading: 'Order of operations',
        body: 'For `Annotated[str, StringConstraints(strip_whitespace=True, to_upper=True, max_length=2)]` with input `"  in "`:\n1. strip → `"in"`\n2. upper → `"IN"`\n3. length check (2 ≤ 2) ✅',
      },
    ],
    examples: [
      {
        id: 'string-validation-demo',
        title: 'Normalise and validate strings',
        language: 'python',
        filename: 'strings.py',
        description: 'The country code is stripped and upper-cased before its length is checked; the slug must match a pattern; the plan must be one of three words.',
        code: String.raw`from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints, ValidationError

CountryCode = Annotated[str, StringConstraints(strip_whitespace=True, to_upper=True, min_length=2, max_length=2)]
Slug = Annotated[str, StringConstraints(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")]


class Store(BaseModel):
    name: str = Field(min_length=1, max_length=50)
    country: CountryCode
    slug: Slug
    plan: Literal["free", "pro", "enterprise"]


print(Store(name="Chai Corner", country="  in ", slug="chai-corner", plan="pro"))

try:
    Store(name="", country="India", slug="Chai Corner!", plan="gold")
except ValidationError as e:
    for err in e.errors():
        print(err["loc"][0], "->", err["msg"])`,
        lineByLine: [
          { lines: '5', text: 'CountryCode: strip spaces, convert to upper case, then require exactly 2 characters.' },
          { lines: '6', text: 'Slug: lowercase words joined by single hyphens, e.g. "chai-corner".' },
          { lines: '13', text: '`Literal` allows only the listed plans.' },
          { lines: '16', text: '"  in " becomes "IN".' },
          { lines: '18-22', text: 'Every field is invalid; each error is printed on one line.' },
        ],
        output: `name='Chai Corner' country='IN' slug='chai-corner' plan='pro'
name -> String should have at least 1 character
country -> String should have at most 2 characters
slug -> String should match pattern '^[a-z0-9]+(?:-[a-z0-9]+)*$'
plan -> Input should be 'free', 'pro' or 'enterprise'`,
        runnable: true,
        packages: ['pydantic'],
      },
      {
        id: 'string-email-url',
        title: 'Emails and URLs',
        language: 'python',
        filename: 'email_url.py',
        description: 'EmailStr normalises the domain part to lower case; AnyHttpUrl only accepts http/https and normalises the URL (adds a trailing slash).',
        code: `from pydantic import AnyHttpUrl, BaseModel, EmailStr, ValidationError


class Contact(BaseModel):
    email: EmailStr
    homepage: AnyHttpUrl


c = Contact(email="Asha@Example.COM", homepage="https://asha.dev")
print(c.email, c.homepage)

try:
    Contact(email="not-an-email", homepage="ftp://files")
except ValidationError as e:
    for err in e.errors():
        print(err["loc"][0], "->", err["msg"])`,
        lineByLine: [
          { lines: '5', text: '`EmailStr` uses the `email-validator` package to check the address.' },
          { lines: '6', text: '`AnyHttpUrl` accepts only http:// and https:// URLs.' },
          { lines: '9-10', text: 'The domain is lower-cased (the local part "Asha" is kept as typed); the URL gets a trailing slash.' },
        ],
        run: 'pip install "pydantic[email]" && python email_url.py',
        output: `Asha@example.com https://asha.dev/
email -> value is not a valid email address: An email address must have an @-sign.
homepage -> URL scheme should be 'http' or 'https'`,
        outputNote: 'Not runnable in the browser because it needs the email-validator package.',
      },
    ],
    commonMistakes: [
      { mistake: 'Writing your own email regex.', why: 'Email syntax is surprisingly complex; home-made regexes reject valid and accept invalid addresses.', fix: 'Use `EmailStr`.' },
      { mistake: 'Forgetting that `pattern` is not anchored.', why: 'Without `^...$` a pattern matches if it appears anywhere in the string.', fix: 'Always anchor patterns.' },
      { mistake: 'Storing emails exactly as typed and comparing them case-sensitively.', why: '"Asha@Example.com" and "asha@example.com" become two accounts.', fix: 'Normalise (e.g. lower-case) with a validator or StringConstraints before storing.' },
    ],
    bestPractices: [
      'Strip whitespace on all input strings (`str_strip_whitespace=True` in model_config).',
      'Use `Literal`/`Enum` for codes with a known set of values.',
      'Cap every string with max_length.',
    ],
    realWorld: 'A multi-country marketplace uses `CountryCode` and `CurrencyCode` Annotated types. A seller typing " in " in the onboarding form is stored as "IN", so tax rules lookups never miss.',
    quiz: [
      { question: 'With `StringConstraints(strip_whitespace=True, max_length=2)`, is "  in " valid?', options: ['No, it has 5 characters', 'Yes, it is stripped to "in" first', 'Only in strict mode', 'It becomes None'], answer: 1, explanation: 'Transformations run before the length check.' },
      { question: 'Which type should validate an email address?', options: ['str with pattern', 'EmailStr', 'HttpUrl', 'Literal'], answer: 1, explanation: 'EmailStr uses a dedicated, well-tested validator.' },
      { question: 'What does `Literal["free", "pro"]` do with "Pro"?', options: ['Accepts it', 'Converts to "pro"', 'Rejects it', 'Converts to "free"'], answer: 2, explanation: 'Literal matching is exact and case-sensitive.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-number-validation',
    moduleId: 'm06',
    groupId: 'm06-fields',
    title: 'Number Validation',
    summary: 'Range limits, multiples, exact decimals for money, and strict mode when you do not want "5" to become 5.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['pydantic-field-constraints'],
    related: ['pydantic-string-validation', 'pydantic-model-config', 'pydantic-field-types'],
    keywords: ['int', 'float', 'Decimal', 'gt', 'le', 'multiple_of', 'max_digits', 'decimal_places', 'strict', 'StrictInt'],
    learningObjectives: [
      'Restrict number ranges and multiples',
      'Validate money with Decimal, max_digits and decimal_places',
      'Turn on strict mode when automatic conversion is not wanted',
    ],
    what:
      'Number validation ensures a numeric value is the right kind (`int`, `float`, `Decimal`), within the right range (`gt`, `ge`, `lt`, `le`), and has the right shape (`multiple_of`, `max_digits`, `decimal_places`).',
    why: 'Negative quantities, 0% or 150% discounts, prices with three decimal places, or "2.5 items" are all valid *types* but invalid *values*. Catching them at the API edge keeps orders, payments and ML inputs sensible.',
    how:
      '- **Lax conversion:** `"12"` → 12; `2.0` → 2 for `int`; but `2.5` → error for `int` (it would lose information).\n- **Ranges:** `Field(gt=0, le=1000)`.\n- **Steps:** `multiple_of=6` (packs of six).\n- **Money:** `Decimal` with `max_digits` (total digits) and `decimal_places` (digits after the point).\n- **Strict mode:** `StrictInt`, `Field(strict=True)`, or `model_config = ConfigDict(strict=True)` — no conversion at all; `"5"` is rejected for an `int`. (Pydantic also has `PositiveInt`, `NonNegativeFloat`, etc. as shortcuts.)',
    when: 'Quantities, prices, percentages, ratings, pagination limits, ML features with known physical ranges.',
    whenNot: 'Strict mode is usually wrong for query/path parameters — those are always strings in the URL, and FastAPI relies on conversion. Use strict mode for JSON bodies only when clients must send correct types.',
    where: 'Shopping carts, payments, ratings (1–5), ML features like `age: int = Field(ge=0, le=120)`.',
    explanation: [
      {
        heading: 'Lax vs strict in one picture',
        body: '- Lax (default): `"12"` → 12, `12.0` → 12, `12.5` → error, and even `True` → 1 (bools are accepted as ints in lax mode).\n- Strict: only a real `int` is accepted for an int field.\n\nFastAPI query/path values always arrive as text, so they rely on lax conversion.',
      },
      {
        heading: 'Handy ready-made number types',
        body: '`PositiveInt` (> 0), `NonNegativeInt` (≥ 0), `NegativeFloat`, `PositiveFloat`, `FiniteFloat` (no inf/nan) — all importable from `pydantic`. They are shortcuts for `Annotated[int, Field(gt=0)]` and friends.',
      },
    ],
    examples: [
      {
        id: 'number-validation-demo',
        title: 'Ranges, multiples and decimals',
        language: 'python',
        filename: 'numbers.py',
        description: 'A product with a quantity range, pack size, exact price and a capped discount.',
        code: `from decimal import Decimal

from pydantic import BaseModel, Field, ValidationError


class Product(BaseModel):
    quantity: int = Field(gt=0, le=1000)
    pack_size: int = Field(default=1, multiple_of=6)
    price: Decimal = Field(gt=0, max_digits=8, decimal_places=2)
    discount: float = Field(default=0.0, ge=0, le=0.9)


print(Product(quantity="12", pack_size=12, price="19.99"))

try:
    Product(quantity=0, pack_size=10, price="19.999", discount=1.5)
except ValidationError as e:
    for err in e.errors():
        print(err["loc"][0], "->", err["msg"])

# Careful: float -> int only works if there is no fractional part
try:
    Product(quantity=2.5, price=10)
except ValidationError as e:
    print(e.errors()[0]["msg"])`,
        lineByLine: [
          { lines: '7', text: '1 to 1000 items.' },
          { lines: '8', text: 'Must be a multiple of 6. (The default 1 is not checked — defaults are not validated unless `validate_default=True`.)' },
          { lines: '9', text: 'Up to 8 digits in total, at most 2 after the decimal point: 999999.99 max.' },
          { lines: '10', text: 'Discount as a fraction: 0 to 0.9 (max 90%).' },
          { lines: '13', text: '"12" → 12, "19.99" → Decimal("19.99").' },
          { lines: '23-26', text: '2.5 cannot become an int without losing information → error.' },
        ],
        output: `quantity=12 pack_size=12 price=Decimal('19.99') discount=0.0
quantity -> Input should be greater than 0
pack_size -> Input should be a multiple of 6
price -> Decimal input should have no more than 2 decimal places
discount -> Input should be less than or equal to 0.9
Input should be a valid integer, got a number with a fractional part`,
        runnable: true,
        packages: ['pydantic'],
      },
      {
        id: 'number-strict-demo',
        title: 'Lax vs strict mode',
        language: 'python',
        filename: 'strict.py',
        description: 'Strict types refuse to convert. You can make one field strict or the whole model.',
        code: `from pydantic import BaseModel, ConfigDict, StrictInt, ValidationError


class Lax(BaseModel):
    count: int


class Strict(BaseModel):
    count: StrictInt


print(Lax(count="5"))
try:
    Strict(count="5")
except ValidationError as e:
    print(e.errors()[0]["msg"])


class AllStrict(BaseModel):
    model_config = ConfigDict(strict=True)
    count: int
    ok: bool

try:
    AllStrict(count=1, ok="true")
except ValidationError as e:
    print(e.errors()[0]["msg"])`,
        lineByLine: [
          { lines: '4-5', text: 'Default (lax): strings that look like ints are converted.' },
          { lines: '8-9', text: '`StrictInt` only accepts real ints.' },
          { lines: '19-22', text: '`strict=True` in model_config makes every field strict.' },
        ],
        output: `count=5
Input should be a valid integer
Input should be a valid boolean`,
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      { mistake: 'Using float for prices and comparing with ==.', why: 'Floating-point rounding makes 19.99 * 3 not exactly 59.97.', fix: 'Use Decimal with decimal_places=2, sent as a string in JSON.' },
      { mistake: 'Expecting defaults to be validated.', why: 'Pydantic trusts defaults, so `pack_size: int = Field(default=1, multiple_of=6)` silently allows 1.', fix: 'Pick a valid default, or set `validate_default=True`.' },
      { mistake: 'Turning on strict mode for query parameters.', why: 'URL values are always strings, so everything fails.', fix: 'Keep the default lax mode for path/query/header values.' },
    ],
    bestPractices: [
      'Give every number exposed to clients a sensible upper and lower bound.',
      'Use PositiveInt / NonNegativeInt / Decimal shortcuts when they fit.',
      'Accept money as strings ("19.99") into Decimal fields to avoid float rounding on the client side too.',
    ],
    realWorld: 'An ML API serving a house-price model validates `bedrooms: int = Field(ge=0, le=20)` and `area_sqft: float = Field(gt=100, lt=20000)`. Inputs outside the training range are rejected before the model produces a meaningless prediction.',
    quiz: [
      { question: 'What happens to `quantity=2.5` for an `int` field in lax mode?', options: ['Rounded to 2', 'Rounded to 3', 'ValidationError', 'Stored as 2.5'], answer: 2, explanation: 'Converting would lose the fractional part, so Pydantic refuses.' },
      { question: 'Which settings accept 12345.67 but reject 12345.678?', options: ['max_digits=7, decimal_places=2', 'max_digits=8, decimal_places=3', 'le=12345', 'multiple_of=0.01 only'], answer: 0, explanation: '12345.67 has 7 digits with 2 decimals; 12345.678 has 3 decimal places.' },
      { question: 'With `ConfigDict(strict=True)`, what happens to `count="5"` for `count: int`?', options: ['Converted to 5', 'Rejected', 'Stored as "5"', 'Becomes 0'], answer: 1, explanation: 'Strict mode disables conversion.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-nested-models',
    moduleId: 'm06',
    groupId: 'm06-fields',
    title: 'Lists and Nested Models',
    summary: 'Use a model as the type of another model’s field (and list[Model]) to validate structured, multi-level data.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['pydantic-basemodel', 'pydantic-field-types', 'python-dicts-lists'],
    related: ['pydantic-nested-json', 'pydantic-model-dump', 'request-body'],
    keywords: ['nested model', 'list of models', 'sub-model', 'composition', 'loc', 'nested validation'],
    learningObjectives: [
      'Use a model as a field type',
      'Validate lists of models',
      'Read error locations like ("items", 0, "quantity")',
    ],
    what:
      'A **nested model** is a model used as the type of a field in another model: `shipping: Address`. A **list of models** is `items: list[Item]`. Pydantic validates the inner data recursively, at every level.',
    why: 'Real data is rarely flat. An order has a shipping address and a list of line items; a blog post has an author and comments. Nested models describe that structure clearly, reuse small models (Address appears in Order, User, Warehouse…) and validate every level with precise error locations.',
    how:
      '1. Pydantic sees `shipping: Address` and builds the Address validator inside the Order validator.\n2. Input for a nested field can be a dict (from JSON) or an existing Address instance.\n3. For `list[Item]`, each element is validated as an `Item`.\n4. Errors carry a **location path**: `("items", 0, "quantity")` means “the `quantity` of the first item”.\n5. After validation, you navigate with attributes: `order.shipping.city`, `order.items[1].unit_price`.',
    when: 'Whenever a JSON object contains objects or arrays of objects.',
    whenNot: 'Avoid nesting deeper than necessary (5+ levels) in request bodies — it makes APIs hard to use. Flatten or split into separate endpoints.',
    where: 'Orders with items, invoices with lines, users with addresses, ML batch requests (`instances: list[Features]`).',
    analogy: 'Like Russian dolls: the inspector opens the big doll (Order), checks it, then opens each smaller doll inside (Address, each Item) and checks those too.',
    explanation: [
      {
        heading: 'Reading nested error locations',
        body: '`("shipping", "pincode")` → the pincode inside shipping is wrong.\n`("items", 0, "quantity")` → the quantity of the item at index 0.\n\nIn FastAPI 422 responses the location starts with `"body"`: `["body", "items", 0, "quantity"]`.',
      },
      {
        heading: 'Other container types',
        body: '`dict[str, Item]` (a mapping of ids to items), `set[str]` (unique values), `tuple[float, float]` (fixed size), `list[list[float]]` (a matrix, common for ML batch inputs).',
      },
    ],
    examples: [
      {
        id: 'nested-order-demo',
        title: 'An order with an address and items',
        language: 'python',
        filename: 'nested.py',
        description: 'Dicts are turned into Address and Item objects; the model also has a normal method. The bad order fails at two different depths.',
        code: `from pydantic import BaseModel, ValidationError


class Address(BaseModel):
    street: str
    city: str
    pincode: str


class Item(BaseModel):
    name: str
    quantity: int
    unit_price: float


class Order(BaseModel):
    order_id: int
    customer: str
    shipping: Address
    items: list[Item]
    notes: list[str] = []

    def total(self) -> float:
        return sum(i.quantity * i.unit_price for i in self.items)


order = Order(
    order_id=101,
    customer="Asha",
    shipping={"street": "12 MG Road", "city": "Bengaluru", "pincode": "560001"},
    items=[
        {"name": "Pen", "quantity": 3, "unit_price": 10},
        {"name": "Notebook", "quantity": "2", "unit_price": "45.5"},
    ],
)
print(order.shipping.city)
print(order.items[1])
print(order.total())

try:
    Order(order_id=102, customer="Ravi",
          shipping={"street": "1 Park St", "city": "Kolkata"},
          items=[{"name": "Pen", "quantity": "many", "unit_price": 10}])
except ValidationError as e:
    for err in e.errors():
        print(err["loc"], err["msg"])`,
        lineByLine: [
          { lines: '4-13', text: 'Two small, reusable models.' },
          { lines: '19-20', text: '`shipping` is one Address; `items` is a list of Item objects.' },
          { lines: '23-24', text: 'Models can have methods that use the validated data.' },
          { lines: '27-35', text: 'Plain dicts are given; Pydantic converts them (including "2" → 2 and "45.5" → 45.5).' },
          { lines: '36-38', text: 'Navigate with attributes; total = 3×10 + 2×45.5 = 121.0.' },
          { lines: '40-46', text: 'Missing pincode (level 2) and a bad quantity inside the first item (level 3).' },
        ],
        output: `Bengaluru
name='Notebook' quantity=2 unit_price=45.5
121.0
('shipping', 'pincode') Field required
('items', 0, 'quantity') Input should be a valid integer, unable to parse string as an integer`,
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      { mistake: 'Typing a nested field as `dict` instead of a model.', why: 'Inner keys are not validated or documented.', fix: 'Create a small model and use it as the type.' },
      { mistake: 'Using `list` without an item type (`items: list`).', why: 'Anything is accepted inside.', fix: 'Write `list[Item]`.' },
      { mistake: 'Forgetting to limit list sizes.', why: 'A request with 1 000 000 items can exhaust memory.', fix: '`items: list[Item] = Field(min_length=1, max_length=100)`.' },
    ],
    bestPractices: [
      'Build big models out of small, reusable ones.',
      'Put `min_length=1` on lists that must not be empty (an order with no items).',
      'Show nested error locations to users — they point exactly to the wrong field.',
    ],
    realWorld: 'An e-commerce checkout endpoint receives `{customer, shipping_address, billing_address, items: [...], payment}`. Address is reused twice, Item has its own quantity rules, and a wrong quantity in item #3 returns `["body","items",2,"quantity"]` so the frontend can highlight that exact row.',
    quiz: [
      { question: 'What does the error location ("items", 2, "price") mean?', options: ['The second item’s price', 'The third item’s price', 'Two prices are wrong', 'The price field of the order'], answer: 1, explanation: 'Indexes start at 0, so 2 is the third element.' },
      { question: 'What can you pass for a field typed `shipping: Address`?', options: ['Only an Address instance', 'A dict or an Address instance', 'Only a JSON string', 'Only None'], answer: 1, explanation: 'Pydantic validates dicts into the nested model and also accepts existing instances.' },
      { question: 'How do you validate an array of objects in a body?', options: ['items: list', 'items: list[dict]', 'items: list[Item]', 'items: Item'], answer: 2, explanation: 'list[Item] validates every element as an Item model.' },
    ],
    challenge: {
      title: 'Classroom model',
      description: 'Create `Student(name: str, marks: int 0–100)` and `Classroom(teacher: str, students: list[Student] with 1–40 entries)`. Add a method `average()` and print it for a class of three students.',
      hints: ['Use Field(ge=0, le=100) for marks.', 'Use Field(min_length=1, max_length=40) for the list.'],
      solution: `from pydantic import BaseModel, Field


class Student(BaseModel):
    name: str
    marks: int = Field(ge=0, le=100)


class Classroom(BaseModel):
    teacher: str
    students: list[Student] = Field(min_length=1, max_length=40)

    def average(self) -> float:
        return sum(s.marks for s in self.students) / len(self.students)


c = Classroom(teacher="Ms. Rao", students=[
    {"name": "A", "marks": 80}, {"name": "B", "marks": 90}, {"name": "C", "marks": 70},
])
print(c.average())  # 80.0`,
    },
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-nested-json',
    moduleId: 'm06',
    groupId: 'm06-fields',
    title: 'Nested JSON',
    summary: 'Map deeply nested and recursive JSON (comments with replies, trees) to models and validate it straight from JSON text.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['pydantic-nested-models', 'what-is-json'],
    related: ['pydantic-model-dump', 'pydantic-basemodel'],
    keywords: ['nested json', 'recursive model', 'self-referencing', 'tree', 'forward reference', 'model_validate_json'],
    learningObjectives: [
      'Translate a JSON document into a set of models',
      'Write a self-referencing (recursive) model',
      'Validate JSON text with model_validate_json and dump it back',
    ],
    what:
      '**Nested JSON** is JSON where objects contain objects and arrays of objects — sometimes recursively, like a comment that has replies, which are comments that have replies… Pydantic models can mirror any such structure.',
    why: 'Third-party APIs, webhooks and frontends often send deeply nested payloads. Mapping them to models gives you safe attribute access (`post.comments[0].replies[0].author.name`) instead of fragile chains of `data["comments"][0]["replies"]…` that crash with KeyError.',
    how:
      '1. Start at the leaves: write a model for the smallest objects (Author).\n2. Build outward: Comment uses Author, Post uses Author and list[Comment].\n3. For recursion, reference the class by name in quotes: `replies: list["Comment"] = []` (a *forward reference*). Pydantic resolves it automatically once the class exists.\n4. Validate raw text with `Post.model_validate_json(raw)` — parsing and validation happen in one fast step.\n5. Convert back with `model_dump()` / `model_dump_json()`.',
    when: 'Webhook payloads (Stripe, GitHub), configuration files, tree structures (categories, folders, comment threads), LLM structured outputs.',
    whenNot: 'If you only need one or two values from a huge third-party payload, model just those fields — Pydantic ignores extra keys by default.',
    where: 'GitHub webhooks (`pull_request.head.repo.owner.login`), nested product categories, threaded discussions.',
    explanation: [
      {
        heading: 'From JSON to models: a recipe',
        body: '1. Paste a real sample payload.\n2. Every `{...}` object becomes a model; every `[...]` array becomes `list[Model]` (or `list[str]`…).\n3. Keys whose values vary (like a map of ids) become `dict[str, Model]`.\n4. Keys that may be absent get defaults; keys that may be `null` get `| None`.',
      },
      {
        heading: 'Recursive models',
        body: 'A model that contains itself (`replies: list["Comment"]`) represents trees of any depth. The quotes make it a *forward reference* — the name is looked up after the class has been created.',
      },
    ],
    examples: [
      {
        id: 'nested-json-recursive',
        title: 'Posts with recursive comments',
        language: 'python',
        filename: 'nested_json.py',
        description: 'The `Comment` model refers to itself through `replies`. The whole document is validated directly from JSON text.',
        code: `import json

from pydantic import BaseModel


class Author(BaseModel):
    name: str
    followers: int


class Comment(BaseModel):
    author: Author
    text: str
    replies: list["Comment"] = []


class Post(BaseModel):
    title: str
    author: Author
    comments: list[Comment]
    metadata: dict[str, list[str]]


raw = """
{
  "title": "Pydantic is great",
  "author": {"name": "Asha", "followers": 120},
  "comments": [
    {"author": {"name": "Ravi", "followers": 5}, "text": "Agreed!",
     "replies": [{"author": {"name": "Asha", "followers": 120}, "text": "Thanks!"}]}
  ],
  "metadata": {"topics": ["python", "validation"]}
}
"""
post = Post.model_validate_json(raw)
print(post.comments[0].replies[0].text)
print(post.comments[0].replies[0].author.name)
print(post.metadata["topics"])
print(json.dumps(post.model_dump(), indent=2)[:220])`,
        lineByLine: [
          { lines: '6-8', text: 'Leaf model.' },
          { lines: '11-14', text: '`list["Comment"]` — a forward reference to the class being defined, making the model recursive.' },
          { lines: '17-21', text: 'The top-level model; `metadata` is a dict whose values are lists of strings.' },
          { lines: '35', text: 'Parse + validate the JSON text in one call.' },
          { lines: '36-38', text: 'Deep, safe attribute access.' },
          { lines: '39', text: 'Dump back to a dict, pretty-print it, and show only the first 220 characters.' },
        ],
        output: `Thanks!
Asha
['python', 'validation']
{
  "title": "Pydantic is great",
  "author": {
    "name": "Asha",
    "followers": 120
  },
  "comments": [
    {
      "author": {
        "name": "Ravi",
        "followers": 5
      },
      "text": "Agreed!",`,
        outputNote: 'The last print is deliberately cut at 220 characters.',
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      { mistake: 'Writing `replies: list[Comment]` without quotes inside Comment.', why: 'The name `Comment` does not exist yet while its body is being executed → NameError.', fix: 'Use a string forward reference `list["Comment"]` (or `from __future__ import annotations`).' },
      { mistake: 'Modelling the whole 200-field third-party payload.', why: 'Lots of work and breaks when the provider adds fields.', fix: 'Model only what you use; unknown keys are ignored by default.' },
    ],
    bestPractices: [
      'Model from the leaves upward; give every object in the JSON its own small model.',
      'Use `model_validate_json` for JSON text — it is the fastest path.',
      'Limit recursion depth/size of user-supplied trees to avoid abuse.',
    ],
    realWorld: 'A GitHub-integration service receives `pull_request` webhooks. It models only `action`, `pull_request.number`, `pull_request.head.ref` and `repository.full_name` — four nested models — and ignores the hundreds of other keys.',
    quiz: [
      { question: 'How do you reference a model inside its own definition?', options: ['list[Comment]', 'list["Comment"]', 'list[self]', 'It is impossible'], answer: 1, explanation: 'A quoted forward reference is resolved after the class is created.' },
      { question: 'What does Pydantic do with JSON keys that are not in the model (default config)?', options: ['Raises an error', 'Ignores them', 'Adds them as attributes', 'Stores them in metadata'], answer: 1, explanation: 'The default is extra="ignore"; use extra="forbid" to reject them.' },
      { question: 'Best method to validate raw JSON text?', options: ['Model(**json.loads(text))', 'Model.model_validate_json(text)', 'Model.model_dump_json(text)', 'Model.parse(text)'], answer: 1, explanation: 'model_validate_json does parsing and validation in a single fast pass.' },
    ],
  },
];
