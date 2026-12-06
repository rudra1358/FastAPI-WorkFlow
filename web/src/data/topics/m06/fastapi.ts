import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-request-validation',
    moduleId: 'm06',
    groupId: 'm06-fastapi',
    title: 'Request Validation in FastAPI',
    summary: 'FastAPI validates path, query, header and body data with Pydantic before your function runs — and answers invalid requests with a detailed 422 response.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 25,
    prerequisites: ['request-body', 'pydantic-nested-models', 'pydantic-field-constraints'],
    related: ['validation-errors', 'pydantic-response-validation', 'parameter-validation', 'custom-exception-handlers'],
    keywords: ['422', 'Unprocessable Entity', 'Unprocessable Content', 'RequestValidationError', 'detail', 'loc', 'msg', 'json_invalid', 'request body'],
    learningObjectives: [
      'Trace what happens when valid and invalid data reaches an endpoint',
      'Read every key of a 422 error body (type, loc, msg, input, ctx)',
      'Combine body models with query/path parameters',
    ],
    what:
      '**Request validation** is FastAPI checking all incoming data — the JSON body, path parameters, query parameters, headers, cookies — against the types and models in your endpoint’s signature. If anything is wrong, FastAPI responds with **HTTP 422 Unprocessable Content** (older name: Unprocessable Entity) and a JSON list describing every problem. Your function is **not** called.',
    why: 'It means your endpoint code never has to deal with bad input: `order.quantity` is guaranteed to be an int between 1 and 10. Clients get a machine-readable explanation they can show next to the right form field.',
    how:
      '1. Request arrives: `POST /orders?coupon=SAVE10` with a JSON body.\n2. FastAPI reads the body bytes and parses the JSON. Broken JSON → 422 `json_invalid`.\n3. Body data goes to the Pydantic model (`OrderIn`); the query string value goes to `coupon: str | None` with its constraints.\n4. FastAPI **collects all errors from all sources** (path, query, header, body).\n5. Errors → it raises `RequestValidationError`; the default handler returns 422 `{"detail": [...]}`.\n6. No errors → your function is called with typed objects.',
    when: 'Automatically, on every endpoint that declares typed parameters or Pydantic models.',
    whenNot: 'Business checks that need the database (does product 5 exist? is the coupon valid?) are not part of request validation — do them in your code and raise `HTTPException` (404/400/409).',
    where: 'Every FastAPI app. Frontends read `detail[i].loc` to highlight the wrong input field.',
    explanation: [
      {
        heading: 'Anatomy of one error entry',
        body: '- `type` — machine-readable error code (`missing`, `int_parsing`, `less_than_equal`, `string_pattern_mismatch`…)\n- `loc` — where: first item is the source (`"body"`, `"query"`, `"path"`, `"header"`), then the field path (`["body", "address", "city"]`)\n- `msg` — human-readable message\n- `input` — the value that was received\n- `ctx` — extra context such as the limit (`{"le": 10}`)',
      },
      {
        heading: 'Where each kind of parameter comes from',
        body: '- Parameter type is a Pydantic model → **body**\n- Name appears in the path `{...}` → **path**\n- Simple type (int, str…) not in the path → **query**\n- `Annotated[str, Header()]` → **header**\n\nAll of them are validated by Pydantic with the same rules and error format.',
      },
      {
        heading: 'Customising the error response',
        body: 'You can override the default handler with `@app.exception_handler(RequestValidationError)` to change the format (e.g. `{"errors": {"quantity": "..."}}`). That is covered in Module 12 (Error Handling).',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'Valid vs invalid request',
      actors: [
        { id: 'client', label: 'Client', icon: 'Globe', color: 'sky' },
        { id: 'fastapi', label: 'FastAPI', icon: 'Zap', color: 'emerald' },
        { id: 'pydantic', label: 'Pydantic', icon: 'ShieldCheck', color: 'violet' },
        { id: 'fn', label: 'create_order()', icon: 'FunctionSquare', color: 'amber' },
      ],
      steps: [
        { from: 'client', to: 'fastapi', label: 'POST /orders (valid)', detail: 'A body with product_id "5" (a string), quantity 2 and an address.', payload: '{"product_id": "5", "quantity": 2, "address": {...}}' },
        { from: 'fastapi', to: 'pydantic', label: 'validate body + query', detail: 'FastAPI hands the parsed JSON to OrderIn and the coupon to a str validator.' },
        { from: 'pydantic', to: 'fn', label: 'OrderIn(product_id=5, …)', detail: '"5" was converted to 5; all rules passed, so the function runs.' },
        { from: 'fn', to: 'client', label: '200 OK', detail: 'The function result is serialized to JSON.' },
        { from: 'client', to: 'fastapi', label: 'POST /orders (invalid)', detail: 'product_id "abc", quantity 50, address without city and a 2-digit pincode.', payload: '{"product_id": "abc", "quantity": 50, "address": {"pincode": "41"}}' },
        { from: 'fastapi', to: 'pydantic', label: 'validate', detail: 'Pydantic checks every field and collects four errors.' },
        { from: 'pydantic', to: 'fastapi', label: 'ValidationError (4 errors)', detail: 'FastAPI wraps them in a RequestValidationError. The endpoint function is never called.', error: true },
        { from: 'fastapi', to: 'client', label: '422 Unprocessable Content', detail: 'A JSON body with a detail list: type, loc, msg, input (and ctx) per error.', error: true },
      ],
    },
    examples: [
      {
        id: 'request-validation-422',
        title: 'Valid, invalid and broken-JSON requests',
        language: 'python',
        filename: 'main.py',
        description: 'A nested body model plus a constrained query parameter. The test block sends three requests and prints the real responses.',
        code: String.raw`from typing import Annotated

from fastapi import FastAPI, Query
from pydantic import BaseModel, Field

app = FastAPI()


class Address(BaseModel):
    city: str
    pincode: str = Field(pattern=r"^\d{6}$")


class OrderIn(BaseModel):
    product_id: int
    quantity: int = Field(gt=0, le=10)
    address: Address


@app.post("/orders")
def create_order(order: OrderIn, coupon: Annotated[str | None, Query(max_length=10)] = None):
    return {"received": order, "coupon": coupon}


if __name__ == "__main__":
    import json
    from fastapi.testclient import TestClient

    client = TestClient(app)
    ok = client.post("/orders?coupon=SAVE10", json={"product_id": "5", "quantity": 2,
                     "address": {"city": "Pune", "pincode": "411001"}})
    print(ok.status_code, ok.json())
    bad = client.post("/orders", json={"product_id": "abc", "quantity": 50,
                      "address": {"pincode": "41"}})
    print(bad.status_code)
    print(json.dumps(bad.json(), indent=2))
    broken = client.post("/orders", content="{not json", headers={"content-type": "application/json"})
    print(broken.status_code, broken.json())`,
        lineByLine: [
          { lines: '9-11', text: 'A nested model: pincode must be exactly six digits.' },
          { lines: '14-17', text: 'The body model with a quantity limit and the nested address.' },
          { lines: '20-22', text: '`order` (a model) comes from the body; `coupon` (simple type) from the query string, max 10 characters.' },
          { lines: '29-32', text: 'Valid request: "5" becomes 5 and the endpoint runs.' },
          { lines: '33-36', text: 'Invalid request: four problems, all reported together.' },
          { lines: '37-38', text: 'Not even valid JSON → 422 json_invalid.' },
        ],
        executionSteps: [
          'FastAPI receives POST /orders and parses the JSON body.',
          'The body is validated against OrderIn, the query string against the coupon rules.',
          'Valid: create_order() runs and returns a dict containing the model; FastAPI serializes it → 200.',
          'Invalid: Pydantic reports four errors; FastAPI returns 422 without calling create_order().',
          'Broken JSON: parsing fails before model validation → 422 json_invalid.',
        ],
        run: 'python main.py',
        output: String.raw`200 {'received': {'product_id': 5, 'quantity': 2, 'address': {'city': 'Pune', 'pincode': '411001'}}, 'coupon': 'SAVE10'}
422
{
  "detail": [
    {
      "type": "int_parsing",
      "loc": [
        "body",
        "product_id"
      ],
      "msg": "Input should be a valid integer, unable to parse string as an integer",
      "input": "abc"
    },
    {
      "type": "less_than_equal",
      "loc": [
        "body",
        "quantity"
      ],
      "msg": "Input should be less than or equal to 10",
      "input": 50,
      "ctx": {
        "le": 10
      }
    },
    {
      "type": "missing",
      "loc": [
        "body",
        "address",
        "city"
      ],
      "msg": "Field required",
      "input": {
        "pincode": "41"
      }
    },
    {
      "type": "string_pattern_mismatch",
      "loc": [
        "body",
        "address",
        "pincode"
      ],
      "msg": "String should match pattern '^\\d{6}$'",
      "input": "41",
      "ctx": {
        "pattern": "^\\d{6}$"
      }
    }
  ]
}
422 {'detail': [{'type': 'json_invalid', 'loc': ['body', 1], 'msg': 'JSON decode error', 'input': {}, 'ctx': {'error': 'Expecting property name enclosed in double quotes'}}]}`,
        outputNote: 'Real output from FastAPI 0.165 TestClient. In JSON the backslash in the regex is escaped as \\\\d.',
      },
    ],
    commonMistakes: [
      { mistake: 'Sending form data or a query string when the endpoint expects a JSON body.', why: 'FastAPI looks for JSON in the body → 422 missing for the whole body.', fix: 'Send `Content-Type: application/json` with a JSON body (in tests: `client.post(url, json=...)`).' },
      { mistake: 'Wrapping the body: sending `{"order": {...}}` instead of `{...}`.', why: 'With a single body model, FastAPI expects the model’s fields at the top level.', fix: 'Send the fields directly, or use `Body(embed=True)` if you want the wrapper.' },
      { mistake: 'Catching validation problems inside the endpoint with try/except.', why: 'The endpoint is never called for invalid input; the code is dead.', fix: 'Rely on the 422 response, or customise it with an exception handler.' },
    ],
    bestPractices: [
      'Put every rule you can into the schema so it is validated and documented automatically.',
      'Teach frontend developers to map `loc` to form fields.',
      'Return 4xx with HTTPException for business-rule failures that need the database.',
    ],
    realWorld: 'A React checkout form posts to `/orders`. When the API answers 422 with `loc: ["body","address","pincode"]`, the form shows "String should match pattern…" (or a friendlier mapped message) right under the pincode input.',
    quiz: [
      { question: 'Which status code does FastAPI return for a body that fails Pydantic validation?', options: ['400', '404', '422', '500'], answer: 2, explanation: '422 Unprocessable Content is FastAPI’s default for validation errors.' },
      { question: 'In `"loc": ["body", "address", "city"]`, what is "body"?', options: ['The model name', 'The source of the data', 'An error type', 'The HTTP method'], answer: 1, explanation: 'The first element tells you where the value came from: body, query, path, header or cookie.' },
      { question: 'Is the endpoint function executed when validation fails?', options: ['Yes, with None values', 'Yes, with the raw data', 'No', 'Only if it is async'], answer: 2, explanation: 'Validation happens first; on failure FastAPI responds directly.' },
      { question: 'Where should "product 5 does not exist" be handled?', options: ['A Field constraint', 'In the endpoint/service, raising HTTPException(404)', 'In the JSON parser', 'In the response model'], answer: 1, explanation: 'Existence checks need the database, so they belong in your code.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-response-validation',
    moduleId: 'm06',
    groupId: 'm06-fastapi',
    title: 'Response Validation',
    summary: 'A response model (or return type) makes FastAPI validate, filter and document what your endpoint returns — secret fields are stripped automatically.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['response-model', 'pydantic-creating-schemas'],
    related: ['pydantic-request-validation', 'pydantic-model-config', 'pydantic-serialization'],
    keywords: ['response_model', 'return type', 'ResponseValidationError', 'data filtering', 'output schema', '500'],
    learningObjectives: [
      'Declare response models via response_model or return annotations',
      'Explain how filtering removes fields like hashed_password',
      'Understand why invalid responses become 500 errors (ResponseValidationError)',
    ],
    what:
      '**Response validation** means FastAPI checks the data your endpoint *returns* against an output schema before sending it. You declare the schema either with `@app.get(..., response_model=UserOut)` or with a return type annotation `def read_me() -> UserOut:`.',
    why: '- **Security:** only fields in the schema are sent — a dict containing `hashed_password` is filtered down to `id` and `email`.\n- **Correctness:** if your code (or corrupted DB data) produces something that does not match the contract, you find out immediately instead of sending broken data to clients.\n- **Documentation:** the response schema appears in `/docs` so clients know exactly what to expect.',
    how:
      '1. Your function returns something (a dict, an ORM object, a model instance).\n2. FastAPI validates it against the response model (reading attributes for ORM objects).\n3. Fields not in the model are dropped; values are converted (datetime → ISO string).\n4. The validated data is serialized to JSON and sent.\n5. If validation fails, FastAPI raises `ResponseValidationError` → the client gets **500 Internal Server Error** (it is *your* bug, not the client’s), and the details are logged on the server.',
    when: 'On every endpoint that returns structured data — especially anything returning users, accounts or internal records.',
    whenNot: 'For endpoints that return files, streams or a custom `Response`, response models do not apply (use `response_class` or return the Response directly).',
    where: 'Any public API; essential when returning ORM objects with sensitive columns.',
    explanation: [
      {
        heading: 'response_model vs return annotation',
        body: 'Both work. The return annotation (`-> UserOut`) is shorter and checked by your editor. Use `response_model=` when the function returns something of a *different* type than the schema (e.g. it returns a dict or ORM object, but the API contract is `UserOut`) — then the annotation would lie to your type checker. If both are given, `response_model` wins.',
      },
      {
        heading: 'Related options',
        body: '- `response_model_exclude_unset=True` — omit fields that were not set\n- `response_model_exclude_none=True` — omit None values\n- `response_model_by_alias` — use aliases (default True)\n- `list[UserOut]` — for endpoints that return many items',
      },
    ],
    examples: [
      {
        id: 'response-validation-demo',
        title: 'Filtering secrets and catching bad output',
        language: 'python',
        filename: 'main.py',
        description: 'User 1 is returned without the password hash. User 2’s corrupted email makes the response invalid → 500 + ResponseValidationError.',
        code: `from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()


class UserOut(BaseModel):
    id: int
    email: str


FAKE_DB = {
    1: {"id": 1, "email": "asha@example.com", "hashed_password": "$argon2id$secret"},
    2: {"id": 2, "email": None, "hashed_password": "$argon2id$x"},  # corrupted row
}


@app.get("/users/{user_id}", response_model=UserOut)
def read_user(user_id: int):
    return FAKE_DB[user_id]  # contains a password hash!


@app.get("/me")
def read_me() -> UserOut:  # return type annotation works the same way
    return UserOut(id=1, email="asha@example.com")`,
        lineByLine: [
          { lines: '7-9', text: 'The public contract: only id and email.' },
          { lines: '12-15', text: 'Stored data includes a password hash; row 2 is broken (email is None).' },
          { lines: '18-20', text: 'response_model filters the returned dict.' },
          { lines: '23-25', text: 'The same effect with a return annotation.' },
        ],
        executionSteps: [
          'GET /users/1: read_user returns the full dict including hashed_password.',
          'FastAPI validates it against UserOut and keeps only id and email → 200.',
          'GET /users/2: the dict has email=None, which is not a valid str.',
          'FastAPI raises ResponseValidationError; the client gets a plain 500 and the server logs the details.',
        ],
        request: 'GET /users/1\nGET /me\nGET /users/2',
        output: `200 {'id': 1, 'email': 'asha@example.com'}
{'id': 1, 'email': 'asha@example.com'}
500 Internal Server Error
ResponseValidationError
1 validation error:
  {'type': 'string_type', 'loc': ('response', 'email'), 'msg': 'Input should be a valid string', 'input': None}`,
        outputNote: 'Captured with TestClient: the first three lines with raise_server_exceptions=False (what a real client sees), the last three with the default TestClient, which re-raises the server-side exception (first two lines of its message shown).',
      },
    ],
    commonMistakes: [
      { mistake: 'Returning ORM objects or dicts without any response model.', why: 'Every column — including password hashes and internal flags — is sent to the client.', fix: 'Always declare an output schema.' },
      { mistake: 'Thinking a ResponseValidationError is the client’s fault.', why: 'It means your code returned data that breaks your own contract.', fix: 'Fix the data/code; check server logs for the details.' },
      { mistake: 'Annotating `-> UserOut` but returning a dict and getting type-checker errors.', why: 'The annotation claims a UserOut is returned.', fix: 'Use `response_model=UserOut` in the decorator in that case.' },
    ],
    bestPractices: [
      'Have separate input and output schemas; never reuse the Create schema as output.',
      'Use `list[ItemOut]` for collection endpoints.',
      'Keep response validation on — the small cost buys safety and accurate docs.',
    ],
    realWorld: 'A fintech API returns ORM `Account` objects that contain internal risk scores. The `AccountOut` response model exposes only `id`, `balance` and `currency`, so the internal columns can never leak, even when developers add new columns to the table.',
    quiz: [
      { question: 'An endpoint returns a dict with `hashed_password`, but response_model=UserOut (id, email). What does the client get?', options: ['All fields', 'Only id and email', 'A 422 error', 'A 500 error'], answer: 1, explanation: 'Response models filter out fields not in the schema.' },
      { question: 'Which status code results from a ResponseValidationError?', options: ['422', '400', '500', '200'], answer: 2, explanation: 'Invalid output is a server bug, so FastAPI responds with 500.' },
      { question: 'If both `response_model=` and a return annotation are set, which wins?', options: ['The annotation', 'response_model', 'Neither — error', 'Whichever is shorter'], answer: 1, explanation: 'response_model takes priority.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-v2-features',
    moduleId: 'm06',
    groupId: 'm06-fastapi',
    title: 'Pydantic v2 Features & Migrating from v1',
    summary: 'Pydantic v2 rewrote the core in Rust (pydantic-core) for big speed-ups and renamed most APIs — learn the v2 names and the v1 → v2 translation table.',
    kind: 'decision',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['pydantic-model-dump', 'pydantic-field-validators', 'pydantic-model-config'],
    related: ['what-is-pydantic', 'pydantic-model-validators', 'pydantic-serialization'],
    keywords: ['pydantic v2', 'pydantic v1', 'migration', 'pydantic-core', 'rust', 'TypeAdapter', 'parse_obj', 'dict()', 'orm_mode', 'validator', 'root_validator', 'bump-pydantic'],
    learningObjectives: [
      'Name the main improvements of Pydantic v2',
      'Translate v1 code (dict, parse_obj, validator, Config, orm_mode) to v2',
      'Use TypeAdapter to validate non-model types',
    ],
    what:
      '**Pydantic v2** (released mid-2023; this course uses 2.14) is a major rewrite. The validation engine moved into **pydantic-core**, a library written in **Rust**, making validation typically 5–50× faster than v1. The public API was cleaned up: almost every method now starts with `model_`, validators were redesigned, and `class Config` became `model_config`. FastAPI supports only v2 in current versions (v1 support has been removed).',
    why: 'Most tutorials, Stack Overflow answers and older codebases still show v1 syntax. You need to recognise it and know the modern equivalent — v1 names emit deprecation warnings today and will disappear in v3.',
    how:
      'Key v2 features:\n- **Rust core** (pydantic-core) — fast validation and serialization, `model_validate_json` parses JSON in Rust.\n- **Strict mode** — opt-in, no type coercion.\n- **Annotated-based validators** — `AfterValidator`, `BeforeValidator`, `WrapValidator`.\n- **@field_serializer / @model_serializer / @computed_field** — custom output.\n- **TypeAdapter** — validate any type (`list[int]`, `dict[str, Item]`) without a model.\n- **Better JSON Schema** generation (used by FastAPI’s OpenAPI).',
    when: 'Always write new code in v2 style. When you meet v1 code, translate it using the table below (or run the official `bump-pydantic` tool on a codebase).',
    whenNot: 'If you are stuck on a very old project that pins `pydantic<2`, you must use v1 syntax there — but plan an upgrade; FastAPI’s modern versions require v2.',
    where: 'Any code review of older FastAPI projects; migrating projects; reading blog posts written before 2023.',
    explanation: [
      {
        heading: 'v1 → v2 translation table',
        body: '- `model.dict()` → `model.model_dump()`\n- `model.json()` → `model.model_dump_json()`\n- `Model.parse_obj(data)` → `Model.model_validate(data)`\n- `Model.parse_raw(text)` → `Model.model_validate_json(text)`\n- `Model.from_orm(obj)` → `Model.model_validate(obj)` + `from_attributes=True`\n- `model.copy(update=...)` → `model.model_copy(update=...)`\n- `Model.schema()` → `Model.model_json_schema()`\n- `Model.__fields__` → `Model.model_fields`\n- `@validator("x")` → `@field_validator("x")`\n- `@validator("x", pre=True)` → `@field_validator("x", mode="before")`\n- `@root_validator` → `@model_validator(mode="before" | "after")`\n- `class Config: orm_mode = True` → `model_config = ConfigDict(from_attributes=True)`\n- `class Config: allow_population_by_field_name = True` → `ConfigDict(populate_by_name=True)` (newest: `validate_by_name=True`)\n- `class Config: anystr_strip_whitespace = True` → `ConfigDict(str_strip_whitespace=True)`\n- `Field(regex=...)` → `Field(pattern=...)`\n- `conint(gt=0)` / `constr(...)` → `Annotated[int, Field(gt=0)]` (con* still work but are discouraged)\n- `BaseSettings` from `pydantic` → `from pydantic_settings import BaseSettings` (separate package)',
      },
      {
        heading: 'Behaviour changes to know',
        body: '- v2 no longer converts ints/floats to `str` automatically (`name: str` with input `123` is an error).\n- `Optional[X]` without a default is **required** in v2 (in v1 it was implicitly optional with default None).\n- Validators run in a clearly defined order (before → type → after).',
      },
    ],
    examples: [
      {
        id: 'pydantic-v2-api',
        title: 'The v2 API (with v1 names in comments)',
        language: 'python',
        filename: 'v2_api.py',
        description: 'Each line uses the v2 method; the comment shows the v1 name you may see in old code. Ends with TypeAdapter.',
        code: `from pydantic import BaseModel, ConfigDict, TypeAdapter, field_validator


class Item(BaseModel):
    model_config = ConfigDict(from_attributes=True, str_strip_whitespace=True)

    name: str
    price: float

    @field_validator("price")
    @classmethod
    def positive(cls, v: float) -> float:
        if v <= 0:
            raise ValueError("price must be positive")
        return v


item = Item.model_validate({"name": "  Pen ", "price": "10"})   # v1: Item.parse_obj(...)
print(item.model_dump())                                          # v1: item.dict()
print(item.model_dump_json())                                     # v1: item.json()
print(Item.model_validate_json('{"name":"Ink","price":5}'))       # v1: Item.parse_raw(...)
print(item.model_copy(update={"price": 12.0}))                    # v1: item.copy(update=...)
print(list(Item.model_json_schema()["properties"]))               # v1: Item.schema()

# TypeAdapter: validate types that are not models
ints = TypeAdapter(list[int])
print(ints.validate_python(["1", 2, "3"]))
print(ints.dump_json([1, 2, 3]))`,
        lineByLine: [
          { lines: '5', text: 'v2 config (v1: inner `class Config: orm_mode = True; anystr_strip_whitespace = True`).' },
          { lines: '10-15', text: 'v2 field validator (v1: `@validator("price")`).' },
          { lines: '18-23', text: 'Each v2 method with its v1 name.' },
          { lines: '26-28', text: 'TypeAdapter validates and serializes a plain `list[int]` — no model needed.' },
        ],
        output: `{'name': 'Pen', 'price': 10.0}
{"name":"Pen","price":10.0}
name='Ink' price=5.0
name='Pen' price=12.0
['name', 'price']
[1, 2, 3]
b'[1,2,3]'`,
        runnable: true,
        packages: ['pydantic'],
      },
      {
        id: 'pydantic-v1-deprecation',
        title: 'What happens when you use a v1 method',
        language: 'python',
        filename: 'deprecated.py',
        description: 'v1 methods still work in v2 but warn you. Treat these warnings as TODOs.',
        code: `import warnings
warnings.simplefilter("always")
from pydantic import BaseModel

class Item(BaseModel):
    name: str

item = Item(name="Pen")
print(item.dict())`,
        lineByLine: [
          { lines: '1-2', text: 'Make sure warnings are displayed.' },
          { lines: '9', text: 'The v1 method `.dict()` — it works, but emits a deprecation warning.' },
        ],
        output: `deprecated.py:9: PydanticDeprecatedSince20: The \`dict\` method is deprecated; use \`model_dump\` instead. Deprecated in Pydantic V2.0 to be removed in V3.0. See Pydantic V2 Migration Guide at https://errors.pydantic.dev/2.14/migration/
  print(item.dict())
{'name': 'Pen'}`,
        outputNote: 'The warning goes to stderr; the file path prefix is shortened here.',
      },
    ],
    commonMistakes: [
      { mistake: 'Importing BaseSettings from pydantic.', why: 'In v2 it moved to the separate `pydantic-settings` package → import error.', fix: '`pip install pydantic-settings` and `from pydantic_settings import BaseSettings`.' },
      { mistake: 'Assuming `Optional[str]` fields default to None.', why: 'v2 changed this: without a default they are required.', fix: 'Write `x: str | None = None`.' },
      { mistake: 'Ignoring PydanticDeprecatedSince20 warnings.', why: 'The code will break when Pydantic v3 is released.', fix: 'Fix them now with the translation table or `bump-pydantic`.' },
    ],
    bestPractices: [
      'Write v2-only code: `model_*` methods, `field_validator`, `model_validator`, `ConfigDict`.',
      'Use `Annotated` types for reusable constraints and validators.',
      'Run tests with `-W error::DeprecationWarning` occasionally to catch leftovers.',
    ],
    realWorld: 'A team upgrading an older FastAPI service ran `bump-pydantic` on the repository: it rewrote `.dict()` calls, `@validator` decorators and `class Config` blocks. The remaining manual fixes were `Optional` fields that needed explicit `= None` defaults.',
    legacyNote: 'Pydantic v1 (2017–2023) was pure Python. Old FastAPI tutorials use `orm_mode`, `.dict()`, `@validator` and `from pydantic import BaseSettings`. These all have v2 equivalents listed above.',
    quiz: [
      { question: 'What is pydantic-core?', options: ['A plugin for FastAPI', 'The Rust-based validation engine behind Pydantic v2', 'The v1 compatibility layer', 'A database driver'], answer: 1, explanation: 'pydantic-core implements validation and serialization in Rust.' },
      { question: 'v2 replacement for `Model.parse_obj(data)`?', options: ['Model.model_validate(data)', 'Model.model_dump(data)', 'Model.validate(data)', 'Model(**data) only'], answer: 0, explanation: 'model_validate replaces parse_obj.' },
      { question: 'v2 replacement for `class Config: orm_mode = True`?', options: ['model_config = ConfigDict(orm=True)', 'model_config = ConfigDict(from_attributes=True)', 'class Config: from_orm = True', 'Field(orm=True)'], answer: 1, explanation: 'from_attributes in model_config.' },
      { question: 'How do you validate a `list[int]` without defining a model?', options: ['BaseModel.validate_list', 'TypeAdapter(list[int]).validate_python(...)', 'Field(list[int])', 'It is not possible'], answer: 1, explanation: 'TypeAdapter wraps any type with validation and serialization.' },
    ],
  },
];
