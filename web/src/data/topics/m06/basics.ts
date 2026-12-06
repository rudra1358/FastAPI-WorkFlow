import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'what-is-pydantic',
    moduleId: 'm06',
    groupId: 'm06-basics',
    title: 'What is Pydantic?',
    summary: 'Pydantic is a Python library that turns type hints into automatic data parsing and validation — and it is the engine behind FastAPI’s request and response handling.',
    kind: 'tool',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['python-type-hints', 'python-classes-oop', 'pydantic-role'],
    related: ['why-data-validation', 'pydantic-basemodel', 'pydantic-request-validation', 'pydantic-v2-features'],
    keywords: ['pydantic', 'data validation library', 'parsing', 'type hints', 'ValidationError', 'pydantic-core'],
    learningObjectives: [
      'Describe what Pydantic does in one sentence',
      'Explain the difference between parsing (converting) and validating (checking)',
      'Read a ValidationError message',
      'Explain how FastAPI and Pydantic work together',
    ],
    what:
      '**Pydantic** is a Python library for *data validation*. You describe what your data should look like using a class with type hints (for example `age: int`), and Pydantic checks every piece of incoming data against that description.\n\nIt does two jobs at once:\n- **Parsing** (also called *coercion*): converting data into the right type when it is safe, e.g. the text `"25"` becomes the integer `25`.\n- **Validating**: rejecting data that cannot be made correct, e.g. `"twenty"` for an `int`, with a clear error message.',
    why:
      'Data from the outside world (browsers, mobile apps, other services, CSV files) is untrusted. Checking it by hand means writing dozens of `if` statements for every endpoint — boring, error-prone and easy to forget. Pydantic lets you **declare** the rules once, and it enforces them everywhere, consistently, with good error messages. FastAPI builds on this so that your endpoint code only ever receives clean, typed data.',
    how:
      '1. You write a class that inherits from `pydantic.BaseModel` and annotate its fields with types.\n2. When the class is created, Pydantic reads the type hints and builds a fast *validator* (compiled in Rust by the `pydantic-core` package).\n3. When you create an instance — `User(name="Asha", age="25")` — the input goes through that validator.\n4. Every field is parsed and checked. If all are fine you get an object with correctly typed attributes.\n5. If anything is wrong, Pydantic raises **one** `ValidationError` listing **every** problem (not just the first one).',
    when:
      'Use Pydantic whenever data crosses a boundary into your program: HTTP request bodies, API responses, config files and environment variables, messages from queues, JSON from third-party APIs, ML model inputs.',
    whenNot:
      'You do not need Pydantic for purely internal data that your own code creates and already trusts — a simple `dataclass` or plain dict is lighter. Pydantic is also not a database layer: it describes data shapes, while tools like SQLAlchemy (Module 9) store data.',
    where:
      'FastAPI (request bodies, query params, responses), pydantic-settings (configuration), SQLModel, LangChain and the OpenAI/Anthropic Python SDKs, data pipelines and ML serving code. It is one of the most downloaded Python packages.',
    analogy:
      'Pydantic is like the security check at an airport. Every passenger (piece of data) is checked against the rules on the board (your type hints). Small fixable things are fixed on the spot (your water bottle is emptied = "25" becomes 25). Anything that breaks the rules is stopped, with a written reason, before it ever reaches the plane (your business logic).',
    explanation: [
      {
        heading: 'Parsing vs validating',
        body: 'Pydantic is *lenient by default* ("lax mode"): if a value can be converted **without losing information**, it is converted.\n\n- `"25"` → `25` for an `int` field ✅\n- `25.0` → `25` ✅ but `25.5` → error (information would be lost) ❌\n- `"true"`, `"yes"`, `1` → `True` for a `bool` field ✅\n\nIf you want *no* conversion at all, Pydantic also has a **strict mode** (see Number validation).',
      },
      {
        heading: 'How FastAPI and Pydantic work together',
        body: 'FastAPI does not validate anything itself — it **delegates** to Pydantic:\n\n1. FastAPI reads your endpoint signature: `def create(order: OrderIn, limit: int = 10)`.\n2. For each parameter it builds Pydantic validators (a model for the body, simple types for path/query/header values).\n3. When a request arrives, FastAPI collects the raw data (JSON body, URL pieces, headers) and hands it to Pydantic.\n4. Valid → your function is called with real Python objects. Invalid → FastAPI turns Pydantic’s `ValidationError` into an HTTP **422** JSON response, and your function is never called.\n5. On the way out, the `response_model` is also a Pydantic model: it filters and serializes your return value to JSON.\n6. The same models generate the **OpenAPI schema**, which is what you see in Swagger UI at `/docs`.\n\nSo one class gives you: validation, conversion, editor auto-completion, documentation and serialization.',
      },
      {
        heading: 'Installing',
        body: 'Pydantic is installed automatically with FastAPI (`pip install "fastapi[standard]"`). On its own: `pip install pydantic`. For email validation add `pip install "pydantic[email]"`, and for settings management `pip install pydantic-settings`.',
      },
    ],
    visual: {
      type: 'pipeline',
      title: 'Data through Pydantic',
      stages: [
        { id: 'raw', label: 'Raw input', icon: 'FileJson', color: 'slate', detail: 'A dict or JSON string from the outside world. Every value may be the wrong type.', output: '{"name": "Asha", "age": "25"}' },
        { id: 'parse', label: 'Parse / coerce', icon: 'Wand2', color: 'sky', detail: 'Each value is converted to the declared type when that is safe ("25" → 25).' },
        { id: 'check', label: 'Check rules', icon: 'ShieldCheck', color: 'violet', detail: 'Constraints (gt, max_length…) and custom validators run.' },
        { id: 'ok', label: 'Typed object', icon: 'CheckCircle2', color: 'emerald', detail: 'You get a model instance with real Python types — or a ValidationError listing every problem.', output: "User(name='Asha', age=25)" },
      ],
    },
    examples: [
      {
        id: 'pydantic-first-model',
        title: 'Your first Pydantic model',
        language: 'python',
        filename: 'first_model.py',
        description: 'A model with two fields. Valid input is converted; invalid input produces a ValidationError explaining exactly what is wrong.',
        code: `from pydantic import BaseModel, ValidationError


class User(BaseModel):
    name: str
    age: int


# Valid data: the string "25" is converted to the integer 25
user = User(name="Asha", age="25")
print(user)
print(type(user.age))

# Invalid data: Pydantic refuses it and explains why
try:
    User(name="Ravi", age="twenty")
except ValidationError as e:
    print(e)`,
        lineByLine: [
          { lines: '1', text: '`BaseModel` is the base class for all Pydantic models; `ValidationError` is the exception raised for bad data.' },
          { lines: '4-6', text: 'Declare the shape of a user: a `name` that must be a string and an `age` that must be an integer.' },
          { lines: '10', text: 'Create an instance. `age="25"` is text, but it can safely become an int, so Pydantic converts it.' },
          { lines: '11-12', text: 'Printing shows `age=25` (no quotes) and the type is really `int`.' },
          { lines: '15-18', text: '"twenty" cannot become an integer, so a `ValidationError` is raised. Its message names the field, the problem, the error type and the bad input.' },
        ],
        run: 'python first_model.py',
        output: `name='Asha' age=25
<class 'int'>
1 validation error for User
age
  Input should be a valid integer, unable to parse string as an integer [type=int_parsing, input_value='twenty', input_type=str]
    For further information visit https://errors.pydantic.dev/2.14/v/int_parsing`,
        outputNote: 'Real output, Pydantic 2.14.',
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      {
        mistake: 'Thinking type hints alone validate data in plain Python.',
        why: 'Normal Python ignores type hints at runtime — `def f(age: int)` happily accepts "twenty". Only Pydantic (or FastAPI using Pydantic) enforces them.',
        fix: 'Put the data through a Pydantic model (or a FastAPI parameter) when you need the hints enforced.',
      },
      {
        mistake: 'Catching `ValidationError` and only looking at the first error.',
        why: 'Pydantic collects all errors at once; showing only one makes users fix problems one by one.',
        fix: 'Loop over `e.errors()` — FastAPI already returns the full list in its 422 response.',
      },
      {
        mistake: 'Copying Pydantic v1 code (`.dict()`, `@validator`, `class Config`) from old tutorials.',
        why: 'It still partly works but emits deprecation warnings and will break in v3.',
        fix: 'Use the v2 names: `model_dump()`, `@field_validator`, `model_config = ConfigDict(...)`.',
      },
    ],
    bestPractices: [
      'Validate at the boundary: as soon as data enters your system, turn it into a Pydantic model.',
      'Keep business logic working only with validated model objects, never raw dicts from requests.',
      'Learn to read the error format (loc, msg, type, input) — you will see it in every FastAPI 422 response.',
    ],
    realWorld:
      'A food-delivery API receives orders from a mobile app. Its `OrderIn` Pydantic model guarantees that `restaurant_id` is an integer, `items` is a non-empty list and each `quantity` is between 1 and 20. Kitchens never receive an order with a quantity of "lots" — the app gets a 422 with the exact field to fix instead.',
    quiz: [
      {
        question: 'What does `User(name="Asha", age="25")` produce when `age: int`?',
        options: ['A ValidationError', 'A User with age = "25" (a string)', 'A User with age = 25 (an int)', 'A TypeError from Python'],
        answer: 2,
        explanation: 'In the default (lax) mode Pydantic converts "25" to 25 because no information is lost.',
      },
      {
        question: 'In FastAPI, who actually validates the request body?',
        options: ['Uvicorn', 'Starlette', 'Pydantic', 'The browser'],
        answer: 2,
        explanation: 'FastAPI hands the raw body to Pydantic models built from your type hints; on failure it converts the ValidationError into a 422 response.',
      },
      {
        question: 'How many problems does a single ValidationError report?',
        options: ['Only the first one found', 'All problems found in the input', 'At most three', 'None — it just says "invalid"'],
        answer: 1,
        explanation: 'Pydantic validates every field and reports all errors together, each with a location and message.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'why-data-validation',
    moduleId: 'm06',
    groupId: 'm06-basics',
    title: 'Why Data Validation Is Important',
    summary: 'Bad input is the most common source of crashes, corrupted databases and security holes — validating at the door stops all three.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['what-is-pydantic', 'request-body-concept'],
    related: ['pydantic-field-constraints', 'pydantic-request-validation', 'validation-errors'],
    keywords: ['input validation', 'garbage in garbage out', 'security', 'trust boundary', 'fail fast'],
    learningObjectives: [
      'List the problems unvalidated input causes',
      'Explain the idea of a trust boundary and "fail fast"',
      'Compare manual if-checks with declarative Pydantic validation',
    ],
    what:
      '**Data validation** means checking that incoming data has the right *shape* (which fields exist), the right *types* (number, text, date…) and obeys the *rules* of your business (price > 0, discount ≤ 100%, email looks like an email) — **before** you use it.',
    why:
      'Without validation:\n- **Crashes:** `"100" * 0.9` raises a `TypeError` deep inside your code → the client sees a confusing 500 error.\n- **Corrupted data:** a negative quantity or an empty name gets saved to the database and breaks reports months later.\n- **Security holes:** attackers send unexpected fields (`"is_admin": true`), huge strings or weird values to find weaknesses.\n- **Bad error messages:** the user has no idea what they did wrong.\n\nWith validation, bad data is rejected at the door with a clear explanation, and the rest of your code can assume the data is correct.',
    how:
      'The idea is called **"fail fast at the trust boundary"**. A *trust boundary* is the line where data enters your system (an HTTP request, a file upload, a message). At that line you:\n1. Declare the expected shape and rules (a Pydantic model).\n2. Validate every piece of incoming data against it.\n3. Reject invalid data immediately with a precise error (HTTP 422 in FastAPI).\n4. Pass only validated, typed objects to the rest of the code.',
    when: 'Always, for every input that comes from outside your process: request bodies, query strings, headers, uploaded files, environment variables, third-party API responses.',
    whenNot: 'Do not re-validate the same data again and again inside your own functions — validate once at the boundary, then trust the typed object.',
    where: 'Signup forms (email format, password length), payments (positive amounts, currency codes), ML APIs (feature ranges, correct number of features), config loading (required secrets present at startup).',
    analogy: 'A restaurant kitchen checks deliveries at the back door: wrong item, spoiled, or missing — it is sent back right there. If the chef discovered the problem halfway through cooking, the whole dish (and the evening) would be ruined.',
    explanation: [
      {
        heading: 'Three levels of validation',
        body: '1. **Syntax** — is it valid JSON at all?\n2. **Types & shape** — are the required fields present, is `price` a number?\n3. **Business rules** — is `price > 0`, is `check_out` after `check_in`?\n\nFastAPI + Pydantic handle all three: invalid JSON → 422 `json_invalid`; wrong types/missing fields → 422 with `type`/`missing`; rules → constraints and validators.',
      },
      {
        heading: 'Manual checks vs declarative validation',
        body: 'Manual style:\n\n```python\nif "price" not in data: return error("price missing")\nif not isinstance(data["price"], (int, float)): return error("price must be a number")\nif data["price"] <= 0: return error("price must be positive")\n```\n\nDeclarative style:\n\n```python\nclass Order(BaseModel):\n    price: float = Field(gt=0)\n```\n\nThe declarative version is shorter, impossible to forget per-endpoint, reports *all* errors at once, and doubles as API documentation.',
      },
    ],
    examples: [
      {
        id: 'validation-unsafe-vs-safe',
        title: 'Without vs with validation',
        language: 'python',
        filename: 'why_validate.py',
        description: 'The unsafe function crashes deep inside the business logic. The Pydantic version converts safe input and rejects bad input at the door with a clear explanation.',
        code: `# Without validation: bad data silently travels deep into your code
def apply_discount_unsafe(order: dict) -> float:
    return order["price"] * (1 - order["discount"] / 100)

try:
    print(apply_discount_unsafe({"price": "100", "discount": 10}))
except TypeError as e:
    print("Crash deep inside business logic:", e)

# With validation: bad data is stopped at the door
from pydantic import BaseModel, Field, ValidationError


class Order(BaseModel):
    price: float = Field(gt=0)
    discount: int = Field(ge=0, le=100)


def apply_discount(order: Order) -> float:
    return order.price * (1 - order.discount / 100)

print(apply_discount(Order(price="100", discount=10)))

try:
    Order(price=-5, discount=150)
except ValidationError as e:
    print(e)`,
        lineByLine: [
          { lines: '2-3', text: 'An unsafe function that assumes `price` is a number.' },
          { lines: '5-8', text: '`"100"` is a string, so multiplying by a float fails with a TypeError — in a real API that becomes an unhelpful 500 error.' },
          { lines: '14-16', text: 'The model states the rules: price must be > 0, discount between 0 and 100.' },
          { lines: '19-20', text: 'The business function now receives an `Order`, so it can trust the types.' },
          { lines: '22', text: '"100" is converted to 100.0 before the function sees it → 90.0.' },
          { lines: '24-27', text: 'Both rule violations are reported together, each with the field name and reason.' },
        ],
        run: 'python why_validate.py',
        output: `Crash deep inside business logic: can't multiply sequence by non-int of type 'float'
90.0
2 validation errors for Order
price
  Input should be greater than 0 [type=greater_than, input_value=-5, input_type=int]
    For further information visit https://errors.pydantic.dev/2.14/v/greater_than
discount
  Input should be less than or equal to 100 [type=less_than_equal, input_value=150, input_type=int]
    For further information visit https://errors.pydantic.dev/2.14/v/less_than_equal`,
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      { mistake: 'Trusting the frontend to validate.', why: 'Anyone can call your API directly with curl or a script, skipping the frontend completely.', fix: 'Always validate on the server. Frontend validation is only for user convenience.' },
      { mistake: 'Validating deep inside business logic instead of at the boundary.', why: 'Checks get duplicated, forgotten, and errors surface as 500s instead of 422s.', fix: 'Validate once when the data enters (request model), then pass typed objects inward.' },
      { mistake: 'Accepting unknown extra fields silently.', why: 'Clients may think a field (e.g. `is_admin`) did something; typos go unnoticed.', fix: 'Use `model_config = ConfigDict(extra="forbid")` on input models where it matters.' },
    ],
    bestPractices: [
      'Never trust client input — not even from your own frontend.',
      'Encode business rules in the schema (constraints/validators) so they are documented and enforced in one place.',
      'Return all validation errors at once so clients can fix everything in one go.',
      'Put limits on sizes (max_length, max list length) to protect against abuse.',
    ],
    realWorld:
      'A bank transfer API validates that `amount` is a positive Decimal with at most 2 decimal places and that `from_account != to_account`. A buggy mobile build that sent `"amount": "-500"` was rejected with a 422 instead of reversing money between accounts.',
    quiz: [
      { question: 'Where is the best place to validate client input?', options: ['In the frontend only', 'At the trust boundary, when the data enters the server', 'Right before saving to the database', 'Nowhere — databases validate data'], answer: 1, explanation: 'Validate once, as early as possible, on the server. Everything after can trust the data.' },
      { question: 'What usually happens in an API when unvalidated wrong-typed data reaches business logic?', options: ['A clear 422 error', 'A crash that becomes a 500 Internal Server Error, or silently wrong data', 'Python converts it automatically', 'Nothing'], answer: 1, explanation: 'Python does not enforce type hints, so the error shows up late as an exception (500) or silent corruption.' },
      { question: 'Which is a *business rule* rather than a type check?', options: ['price must be a number', 'name must be a string', 'check_out must be after check_in', 'the body must be valid JSON'], answer: 2, explanation: 'Comparing two fields is a business rule — implemented with a model validator.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-basemodel',
    moduleId: 'm06',
    groupId: 'm06-basics',
    title: 'BaseModel',
    summary: 'BaseModel is the class you inherit from to define a data schema; Pydantic validates every instance you create from it.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['what-is-pydantic', 'python-classes-oop', 'python-type-hints'],
    related: ['pydantic-creating-schemas', 'pydantic-field-types', 'pydantic-model-dump', 'request-body'],
    keywords: ['BaseModel', 'model', 'schema', 'model_validate', 'model_validate_json', 'model_fields'],
    learningObjectives: [
      'Define a model by inheriting from BaseModel',
      'Create instances from keyword arguments, dicts and JSON strings',
      'Access, change and inspect model fields',
    ],
    what:
      '`BaseModel` is the base class Pydantic gives you. Any class that inherits from it becomes a **model**: a description of data where each *class attribute with a type hint* is a **field**. Creating an instance of the model automatically validates the data.',
    why:
      'A model gives your data a fixed, documented shape. Instead of passing around dicts where any key may be missing or misspelled (`order["prise"]`), you pass objects with known attributes (`order.price`) that your editor can auto-complete and that are guaranteed to be valid.',
    how:
      '1. `class Product(BaseModel):` — when Python creates the class, Pydantic’s *metaclass* reads the annotations (`id: int`, …).\n2. It builds a *core schema* and a compiled validator for the whole model.\n3. `Product(id=1, …)`, `Product.model_validate(dict)` or `Product.model_validate_json(text)` run the validator.\n4. The result is an instance whose attributes hold converted values. Field metadata is available on the class as `Product.model_fields`.',
    when: 'Use a BaseModel for every structured piece of data that comes in or goes out: request bodies, responses, config, messages, ML inputs/outputs.',
    whenNot: 'For a single simple value (one int, a list of strings) you do not need a whole model — FastAPI parameters or `TypeAdapter(list[int])` are enough.',
    where: '`schemas/` folders of FastAPI projects (`UserCreate`, `UserRead`, `OrderIn`…), request/response objects of SDKs, ML prediction inputs.',
    analogy: 'A BaseModel class is a form template (like a printed visa application). Each instance is one filled-in form; the clerk (Pydantic) checks it the moment it is handed in.',
    explanation: [
      {
        heading: 'Three ways to create an instance',
        body: '```python\nProduct(id=1, name="Pen", price=10)                 # keyword args\nProduct.model_validate({"id": 1, "name": "Pen", "price": 10})   # from a dict\nProduct.model_validate_json(\'{"id": 1, "name": "Pen", "price": 10}\')  # from JSON text\n```\n\n`model_validate_json` is the fastest way to handle JSON text, because parsing and validation happen together in Rust.',
      },
      {
        heading: 'Fields with defaults',
        body: 'A field with a default value (`in_stock: bool = True`) is **optional** — it can be left out. A field with no default is **required**. Details in *Required vs optional fields*.',
      },
      {
        heading: 'Models are normal classes',
        body: 'You can add methods (`def total(self)`), properties and class methods. You can assign to attributes (`p.price = 39.99`) — note that by default assignment is **not** re-validated; set `model_config = ConfigDict(validate_assignment=True)` if you want that.',
      },
      {
        heading: 'Useful class attributes and methods',
        body: '- `Model.model_fields` — dict of field name → field info\n- `Model.model_json_schema()` — JSON Schema (what FastAPI puts into OpenAPI)\n- `instance.model_dump()` / `model_dump_json()` — back to dict / JSON\n- `instance.model_copy(update={...})` — a modified copy\n\nAll Pydantic methods start with `model_` so they never clash with your own field names.',
      },
    ],
    syntax: 'from pydantic import BaseModel\n\nclass Name(BaseModel):\n    field_a: int\n    field_b: str = "default"',
    examples: [
      {
        id: 'basemodel-create',
        title: 'Define and use a model',
        language: 'python',
        filename: 'basemodel_demo.py',
        description: 'One model, created three different ways, then used like a normal object.',
        code: `from pydantic import BaseModel


class Product(BaseModel):
    id: int
    name: str
    price: float
    in_stock: bool = True


p = Product(id=1, name="Keyboard", price=49.99)
print(p)
print(p.name, p.price, p.in_stock)

# Build from a dict (e.g. parsed JSON)
data = {"id": "2", "name": "Mouse", "price": "19.5", "in_stock": "false"}
p2 = Product(**data)
print(p2)

# Or validate straight from a JSON string
p3 = Product.model_validate_json('{"id": 3, "name": "Monitor", "price": 199}')
print(p3)

# Models are normal Python objects
p.price = 39.99
print(p.price)
print(Product.model_fields.keys())`,
        lineByLine: [
          { lines: '4-8', text: 'Four fields. `in_stock` has a default, so it is optional; the others are required.' },
          { lines: '11-13', text: 'Create with keyword arguments; `in_stock` falls back to `True`.' },
          { lines: '16-18', text: 'Unpack a dict. Strings are converted: "2" → 2, "19.5" → 19.5, "false" → False.' },
          { lines: '21-22', text: '`model_validate_json` parses and validates JSON text in one step. `199` becomes `199.0` (a float).' },
          { lines: '25-27', text: 'Attributes can be read and changed. `model_fields` lists the declared fields.' },
        ],
        run: 'python basemodel_demo.py',
        output: `id=1 name='Keyboard' price=49.99 in_stock=True
Keyboard 49.99 True
id=2 name='Mouse' price=19.5 in_stock=False
id=3 name='Monitor' price=199.0 in_stock=True
39.99
dict_keys(['id', 'name', 'price', 'in_stock'])`,
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      { mistake: 'Forgetting to inherit from BaseModel (`class Product:`).', why: 'It is then a plain class: no validation, and FastAPI treats the parameter as a query parameter or fails.', fix: 'Always write `class Product(BaseModel):`.' },
      { mistake: 'Naming a field like a Pydantic method, e.g. `model_config` or `model_dump`, or starting fields with `model_`.', why: 'The `model_` prefix is reserved and Pydantic warns or fails.', fix: 'Pick another name, or use an alias.' },
      { mistake: 'Expecting `p.price = "abc"` to raise an error.', why: 'Assignment is not validated by default.', fix: 'Enable `validate_assignment=True` in model_config, or create a new instance.' },
    ],
    bestPractices: [
      'Use `Model.model_validate_json(text)` when you have raw JSON — it is faster than `json.loads` + `Model(**data)`.',
      'Keep models small and focused; compose bigger ones from smaller ones (nested models).',
      'Name models after their purpose: `ProductCreate`, `ProductRead`, not just `Product2`.',
    ],
    realWorld: 'A shop API defines `class Product(BaseModel)` once. FastAPI uses it to validate POST bodies, to document the request in Swagger UI, and the admin dashboard’s TypeScript types are generated from the same JSON Schema.',
    quiz: [
      { question: 'Which field is optional in `class P(BaseModel): a: int; b: str = "x"`?', options: ['a', 'b', 'both', 'neither'], answer: 1, explanation: 'A field with a default value is optional; `a` has no default so it is required.' },
      { question: 'What is the fastest way to turn a JSON string into a model?', options: ['Model(**json.loads(text))', 'Model.model_validate_json(text)', 'Model.parse_raw(text)', 'eval(text)'], answer: 1, explanation: '`model_validate_json` parses and validates in one pass in Rust. `parse_raw` is the deprecated v1 name; never use eval.' },
      { question: 'Why do Pydantic methods all start with `model_`?', options: ['It is required by Python', 'To avoid clashing with your own field names', 'For speed', 'Because they are private'], answer: 1, explanation: 'A field called `json` or `dict` would clash with v1 method names; v2 moved everything under the `model_` prefix.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-creating-schemas',
    moduleId: 'm06',
    groupId: 'm06-basics',
    title: 'Creating Schemas (Create / Update / Read)',
    summary: 'Real APIs use several related models per resource — one for input, one for updates and one for output — built with inheritance.',
    kind: 'pattern',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['pydantic-basemodel', 'request-body', 'response-model'],
    related: ['pydantic-required-optional', 'pydantic-response-validation', 'schemas-folder', 'pydantic-model-dump'],
    keywords: ['schema', 'UserCreate', 'UserRead', 'UserUpdate', 'DTO', 'inheritance', 'PATCH', 'exclude_unset'],
    learningObjectives: [
      'Explain why one model per resource is not enough',
      'Build Base / Create / Update / Read schemas with inheritance',
      'Use exclude_unset for partial (PATCH) updates',
    ],
    what:
      'A **schema** is a Pydantic model that describes data at an API boundary. For one resource (say a *user*) you normally need several schemas:\n- `UserBase` — fields shared by all the others\n- `UserCreate` — what the client sends to create (includes `password`)\n- `UserUpdate` — what the client may change (every field optional)\n- `UserRead` (or `UserOut`) — what the API returns (has `id`, `created_at`; **no password**)',
    why:
      'Input and output are different: the client must send a password but must never get one back; the server generates the `id` so the client must not send it. Using a single model for everything either leaks secrets or forces clients to send fields they cannot know. Separate schemas make each direction explicit and safe.',
    how:
      '1. Put shared fields in a `Base` class.\n2. Inherit from it and add direction-specific fields (`password` for Create, `id` for Read).\n3. Make an Update schema where every field is `X | None = None`.\n4. In FastAPI: accept `UserCreate`/`UserUpdate` as the body, and set `response_model=UserRead` so the output is filtered.\n5. For PATCH, apply only the fields the client actually sent: `payload.model_dump(exclude_unset=True)`.',
    when: 'For every resource in a CRUD API (users, products, orders…).',
    whenNot: 'For a tiny endpoint whose input and output are identical and harmless (e.g. an echo or a calculator), one model is fine.',
    where: 'The official FastAPI "full-stack" template, most production FastAPI codebases (`app/schemas/user.py`), and SQLModel’s documented `HeroCreate / HeroPublic / HeroUpdate` pattern.',
    analogy: 'A hospital uses different forms for the same patient: an admission form (Create), a change-of-address form (Update) and a discharge summary for the patient (Read). They share a name and date of birth, but the discharge summary never contains the internal billing codes.',
    explanation: [
      {
        heading: 'The naming convention',
        body: '- `XBase` — shared fields\n- `XCreate` — POST body (secrets like password allowed)\n- `XUpdate` — PATCH body (all optional)\n- `XRead` / `XPublic` / `XOut` — response (`id`, timestamps)\n- `XInDB` — internal: what is stored (e.g. `hashed_password`)\n\nPick one naming style and use it everywhere.',
      },
      {
        heading: 'PATCH and exclude_unset',
        body: 'With `UserUpdate(full_name="Asha R.")`, `email` is `None` only because it has a default — the client did not send it. `model_dump(exclude_unset=True)` returns **only fields the client explicitly sent**, so you update `full_name` and leave `email` alone. Without it you would overwrite the email with `None`.',
      },
    ],
    examples: [
      {
        id: 'schemas-family',
        title: 'A schema family for users',
        language: 'python',
        filename: 'schemas.py',
        description: 'Base / Create / Update / Read with inheritance, plus how exclude_unset helps a PATCH.',
        code: `from datetime import datetime

from pydantic import BaseModel, Field


class UserBase(BaseModel):
    email: str
    full_name: str


class UserCreate(UserBase):
    password: str = Field(min_length=8)


class UserUpdate(BaseModel):
    email: str | None = None
    full_name: str | None = None


class UserRead(UserBase):
    id: int
    created_at: datetime


incoming = UserCreate(email="asha@example.com", full_name="Asha Rao", password="s3cretpass")
print(incoming)

# Pretend we saved it and the DB gave us an id + timestamp
row = {**incoming.model_dump(exclude={"password"}), "id": 1, "created_at": "2026-01-01T10:00:00"}
print(UserRead(**row))

patch = UserUpdate(full_name="Asha R.")
print(patch.model_dump(exclude_unset=True))`,
        lineByLine: [
          { lines: '6-8', text: 'Fields every user schema shares.' },
          { lines: '11-12', text: 'Create = Base + password (min 8 chars). Only used for input.' },
          { lines: '15-17', text: 'Update does NOT inherit the required fields: everything is optional so clients can send just what changes.' },
          { lines: '20-22', text: 'Read = Base + server-generated fields. No password field, so it can never be returned.' },
          { lines: '29-30', text: 'Build the output from stored data minus the password; the ISO string becomes a datetime.' },
          { lines: '32-33', text: '`exclude_unset=True` keeps only `full_name`, the one field actually provided.' },
        ],
        output: `email='asha@example.com' full_name='Asha Rao' password='s3cretpass'
email='asha@example.com' full_name='Asha Rao' id=1 created_at=datetime.datetime(2026, 1, 1, 10, 0)
{'full_name': 'Asha R.'}`,
        runnable: true,
        packages: ['pydantic'],
      },
      {
        id: 'schemas-in-fastapi',
        title: 'The same schemas inside FastAPI',
        language: 'python',
        filename: 'main.py',
        description: 'POST accepts UserCreate and returns UserRead (password and hash are filtered out). PATCH updates only the fields sent. Verified with TestClient.',
        code: `from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, EmailStr, Field

app = FastAPI()


class UserBase(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=1, max_length=100)


class UserCreate(UserBase):
    password: str = Field(min_length=8)


class UserUpdate(BaseModel):
    email: EmailStr | None = None
    full_name: str | None = Field(default=None, min_length=1, max_length=100)


class UserRead(UserBase):
    id: int
    created_at: datetime


users: dict[int, dict] = {}


@app.post("/users", response_model=UserRead, status_code=201)
def create_user(payload: UserCreate):
    user_id = len(users) + 1
    users[user_id] = {
        **payload.model_dump(exclude={"password"}),
        "hashed_password": "hash-of-" + payload.password,  # (real hashing in Module 10)
        "id": user_id,
        "created_at": datetime(2026, 1, 1, tzinfo=timezone.utc),
    }
    return users[user_id]


@app.patch("/users/{user_id}", response_model=UserRead)
def update_user(user_id: int, payload: UserUpdate):
    if user_id not in users:
        raise HTTPException(status_code=404, detail="User not found")
    users[user_id].update(payload.model_dump(exclude_unset=True))
    return users[user_id]`,
        lineByLine: [
          { lines: '4', text: '`EmailStr` needs the extra package: `pip install "pydantic[email]"` (included in `fastapi[standard]`).' },
          { lines: '31', text: '`response_model=UserRead` means: whatever the function returns is validated and filtered through UserRead.' },
          { lines: '34-39', text: 'The stored dict contains `hashed_password` — but UserRead has no such field, so it is dropped from the response.' },
          { lines: '47', text: 'Apply only the fields the client sent.' },
        ],
        executionSteps: [
          'POST /users arrives with JSON; FastAPI validates it against UserCreate (email format, password length).',
          'create_user runs with a typed `payload` and stores a dict including a fake password hash.',
          'FastAPI validates the returned dict against UserRead, dropping `hashed_password`, and sends 201.',
          'PATCH /users/1 with only `full_name` → UserUpdate; `exclude_unset` makes sure email is untouched.',
          'Invalid input (bad email, short password) never reaches the function: 422 with both errors.',
        ],
        run: 'fastapi dev main.py',
        request: 'POST /users  {"email": "asha@example.com", "full_name": "Asha Rao", "password": "s3cretpass"}\nPATCH /users/1  {"full_name": "Asha R."}\nPOST /users  {"email": "bad", "full_name": "X", "password": "123"}',
        output: `201 {'email': 'asha@example.com', 'full_name': 'Asha Rao', 'id': 1, 'created_at': '2026-01-01T00:00:00Z'}
200 {'email': 'asha@example.com', 'full_name': 'Asha R.', 'id': 1, 'created_at': '2026-01-01T00:00:00Z'}
422 [(['body', 'email'], 'value is not a valid email address: An email address must have an @-sign.'), (['body', 'password'], 'String should have at least 8 characters')]`,
        outputNote: 'Captured with TestClient (FastAPI 0.165); printed as status code + Python view of the JSON body. The 422 line shows only loc and msg of each error.',
      },
    ],
    commonMistakes: [
      { mistake: 'Returning the Create model (with password) as the response.', why: 'The password (or its hash) is sent back to the client and ends up in logs.', fix: 'Always set `response_model=XRead` (or a return annotation) without secret fields.' },
      { mistake: 'Making UserUpdate inherit from UserCreate.', why: 'All fields stay required, so a PATCH must resend everything.', fix: 'Write Update separately with every field `| None = None`.' },
      { mistake: 'Using `model_dump()` (without exclude_unset) for PATCH.', why: 'Fields the client did not send are `None` and overwrite real data.', fix: 'Use `model_dump(exclude_unset=True)`.' },
    ],
    bestPractices: [
      'One file per resource in `app/schemas/` (user.py, item.py…).',
      'Never put password / hashed_password / internal flags in a Read schema.',
      'Let the server generate ids and timestamps; do not accept them in Create.',
    ],
    realWorld: 'GitHub’s API lets you send `{"name", "private", "description"}` to create a repository, but returns a much larger object with `id`, `owner`, `created_at`, URLs… Those are exactly the Create vs Read schemas.',
    quiz: [
      { question: 'Which schema should contain `password`?', options: ['UserRead', 'UserCreate', 'UserBase', 'All of them'], answer: 1, explanation: 'Only the input schema needs it; output schemas must never include it.' },
      { question: 'Why are all fields optional in UserUpdate?', options: ['To make validation faster', 'So a client can send only the fields it wants to change', 'Because Pydantic requires it', 'So the id can be changed'], answer: 1, explanation: 'Partial updates (PATCH) send only changed fields.' },
      { question: 'What does `model_dump(exclude_unset=True)` return?', options: ['All fields except None ones', 'Only fields explicitly set when the model was created', 'Only required fields', 'An empty dict'], answer: 1, explanation: 'It tracks which fields were provided; defaults that were not provided are left out.' },
    ],
    challenge: {
      title: 'Product schemas',
      description: 'Write ProductBase (name: str, price: float > 0), ProductCreate (adds stock: int ≥ 0), ProductUpdate (all optional) and ProductRead (adds id). Show that `ProductUpdate(price=9.5).model_dump(exclude_unset=True)` gives `{"price": 9.5}`.',
      hints: ['Use `Field(gt=0)` and `Field(ge=0)`.', 'ProductUpdate should inherit from BaseModel, not ProductBase.'],
      solution: `from pydantic import BaseModel, Field


class ProductBase(BaseModel):
    name: str
    price: float = Field(gt=0)


class ProductCreate(ProductBase):
    stock: int = Field(ge=0)


class ProductUpdate(BaseModel):
    name: str | None = None
    price: float | None = Field(default=None, gt=0)
    stock: int | None = Field(default=None, ge=0)


class ProductRead(ProductBase):
    id: int


print(ProductUpdate(price=9.5).model_dump(exclude_unset=True))  # {'price': 9.5}`,
      solutionExplanation: 'Constraints still apply to optional fields when a value is given; `None` is allowed because of `| None`.',
    },
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-field-types',
    moduleId: 'm06',
    groupId: 'm06-basics',
    title: 'Field Types',
    summary: 'The type hint on each field decides how Pydantic parses and validates it — from int and str to datetime, UUID, Decimal, Enum, Literal, lists and dicts.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['pydantic-basemodel', 'python-type-hints'],
    related: ['pydantic-required-optional', 'pydantic-string-validation', 'pydantic-number-validation', 'pydantic-nested-models'],
    keywords: ['types', 'datetime', 'UUID', 'Decimal', 'Enum', 'Literal', 'list', 'dict', 'tuple', 'EmailStr', 'HttpUrl'],
    learningObjectives: [
      'Choose an appropriate type for common kinds of data',
      'Predict how Pydantic converts input for each type',
      'Use Enum and Literal to allow only fixed values',
    ],
    what:
      'Each field’s **type hint** tells Pydantic what kind of value is allowed and how to convert input. Pydantic supports all standard Python types plus many special ones (emails, URLs, UUIDs, constrained types).',
    why: 'Choosing precise types gives you validation for free: a `date` field rejects `"2026-13-45"`, a `UUID` field rejects random strings, a `Literal["en","hi"]` field rejects `"de"` — no extra code.',
    how:
      'Pydantic maps each annotation to a built-in validator:\n- `int`, `float`, `str`, `bool` — basic conversion ("120" → 120; "yes"/"true"/1 → True).\n- `datetime`, `date`, `time` — ISO-8601 strings like `"2026-03-01T09:30:00Z"` (or Unix timestamps).\n- `UUID` — UUID strings → `uuid.UUID`.\n- `Decimal` — exact money values; strings preferred (`"9.99"`).\n- `Enum` subclasses and `Literal[...]` — only listed values.\n- `list[X]`, `set[X]`, `tuple[X, Y]`, `dict[K, V]` — each element validated as X / K / V.\n- Another `BaseModel` — nested object.',
    when: 'Always pick the most specific type that matches the meaning of the data.',
    whenNot: 'Avoid `Any` or bare `dict` for data you control — you lose all validation and documentation.',
    where: 'IDs (`int` or `UUID`), money (`Decimal`), timestamps (`datetime`), statuses (`Enum`/`Literal`), tags (`list[str]`), ML feature vectors (`list[float]`).',
    explanation: [
      {
        heading: 'Cheat sheet',
        body: '- Whole numbers → `int`\n- Measurements → `float`; money → `Decimal`\n- Yes/no → `bool`\n- Points in time → `datetime` (store in UTC); calendar days → `date`\n- Identifiers → `int` or `UUID`\n- Fixed choices → `Literal["a", "b"]` (quick) or `Enum` (reusable, nameable)\n- Email → `EmailStr` (needs `pydantic[email]`); web address → `HttpUrl` / `AnyHttpUrl`\n- Collections → `list[str]`, `dict[str, int]`, `tuple[float, float]`',
      },
      {
        heading: 'Enum vs Literal',
        body: '`Literal["draft", "published"]` is quick and keeps a plain string. A `class Status(str, Enum)` can be reused across models and in code (`Status.published`), and appears as a named enum in OpenAPI. Inheriting from `str` makes it serialize as plain text.',
      },
      {
        heading: 'Collections are converted too',
        body: 'A tuple `("python", "api")` passed to a `list[str]` field becomes a list; a JSON list `[12.97, 77.59]` passed to `tuple[float, float]` becomes a tuple — and the tuple must have exactly two items.',
      },
    ],
    examples: [
      {
        id: 'field-types-tour',
        title: 'A tour of common field types',
        language: 'python',
        filename: 'types_tour.py',
        description: 'Every value is given as text or a "loose" type; the loop prints the final Python type of each field.',
        code: `from datetime import date, datetime
from decimal import Decimal
from enum import Enum
from typing import Literal
from uuid import UUID

from pydantic import BaseModel


class Status(str, Enum):
    draft = "draft"
    published = "published"


class Article(BaseModel):
    id: UUID
    title: str
    views: int
    rating: float
    price: Decimal
    is_featured: bool
    published_on: date
    updated_at: datetime
    status: Status
    language: Literal["en", "hi", "fr"]
    tags: list[str]
    scores: dict[str, int]
    coords: tuple[float, float]


a = Article(
    id="1b4e28ba-2fa1-11d2-883f-0016d3cca427",
    title="Intro to FastAPI",
    views="120",
    rating=4,
    price="9.99",
    is_featured="yes",
    published_on="2026-03-01",
    updated_at="2026-03-01T09:30:00Z",
    status="published",
    language="en",
    tags=("python", "api"),
    scores={"clarity": "9"},
    coords=[12.97, 77.59],
)
for name, value in a:
    print(f"{name:13} {type(value).__name__:9} {value!r}")`,
        lineByLine: [
          { lines: '10-12', text: 'A string Enum: only "draft" or "published" are accepted.' },
          { lines: '15-28', text: 'One field per common type.' },
          { lines: '31-45', text: 'Input deliberately uses strings and loose types to show conversion.' },
          { lines: '46-47', text: 'Iterating over a model yields (field_name, value) pairs.' },
        ],
        output: `id            UUID      UUID('1b4e28ba-2fa1-11d2-883f-0016d3cca427')
title         str       'Intro to FastAPI'
views         int       120
rating        float     4.0
price         Decimal   Decimal('9.99')
is_featured   bool      True
published_on  date      datetime.date(2026, 3, 1)
updated_at    datetime  datetime.datetime(2026, 3, 1, 9, 30, tzinfo=TzInfo(0))
status        Status    <Status.published: 'published'>
language      str       'en'
tags          list      ['python', 'api']
scores        dict      {'clarity': 9}
coords        tuple     (12.97, 77.59)`,
        outputNote: 'The "Z" suffix means UTC, so the datetime is timezone-aware (TzInfo(0) = UTC offset 0).',
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      { mistake: 'Using `float` for money.', why: '0.1 + 0.2 == 0.30000000000000004 — floats cannot represent cents exactly.', fix: 'Use `Decimal` (send it as a string) or store integer cents.' },
      { mistake: 'Using plain `str` for a status with fixed values.', why: 'Typos like "publshed" are accepted and stored.', fix: 'Use `Literal[...]` or an `Enum`.' },
      { mistake: 'Using bare `dict` or `Any` for structured data.', why: 'No validation and no documentation of the inner fields.', fix: 'Define a nested model or `dict[str, int]`.' },
    ],
    bestPractices: [
      'Store and return datetimes in UTC with timezone info.',
      'Prefer `Enum` for values used in several models or in business logic; `Literal` for one-off choices.',
      'Use `EmailStr` / `HttpUrl` instead of hand-written regexes.',
    ],
    realWorld: 'An events API uses `starts_at: datetime`, `ticket_price: Decimal`, `category: Literal["music","tech","sports"]` and `tags: list[str]`. The frontend gets a precise OpenAPI schema, and a request with `"category": "Music"` (capital M) is rejected with the list of allowed values.',
    quiz: [
      { question: 'What type should a price field use?', options: ['float', 'int', 'Decimal', 'str'], answer: 2, explanation: 'Decimal stores exact decimal values; floats have rounding errors.' },
      { question: 'A `Literal["en", "hi"]` field receives "fr". Result?', options: ['It is stored as "fr"', 'ValidationError', 'It is converted to "en"', 'None'], answer: 1, explanation: 'Only the listed values are allowed.' },
      { question: 'What does `tags: list[str]` do with the input `("a", "b")`?', options: ['Error: tuple is not a list', 'Converts it to ["a", "b"]', 'Keeps it as a tuple', 'Joins it into "ab"'], answer: 1, explanation: 'In lax mode Pydantic converts compatible sequences into the declared collection type.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pydantic-required-optional',
    moduleId: 'm06',
    groupId: 'm06-basics',
    title: 'Required vs Optional Fields',
    summary: 'A field is required when it has no default — `X | None` only means "None is allowed", not "can be left out".',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['pydantic-basemodel', 'python-optional-union'],
    related: ['pydantic-field', 'pydantic-creating-schemas', 'pydantic-model-dump'],
    keywords: ['required', 'optional', 'default', 'None', 'Optional', 'nullable', 'missing'],
    learningObjectives: [
      'Make a field required, optional with a default, or nullable',
      'Explain the difference between "optional" and "nullable"',
      'Recognise the `missing` error type',
    ],
    what:
      '- **Required** field: has **no default**. The input must contain it, otherwise you get a `missing` error.\n- **Optional** field: has a **default** (`bio: str = ""`). It can be left out.\n- **Nullable** field: its type allows `None` (`str | None`). The value may be `null`.\n\nThese two ideas are independent: `age: int | None = None` is optional *and* nullable; `website: str | None` (no default) is nullable but still **required**.',
    why: 'Being precise about which data must be present prevents half-filled records and makes your API documentation honest — Swagger UI marks required fields with a red asterisk.',
    how:
      '1. Pydantic checks each field: is there a value in the input?\n2. If not, and there is a default → use the default (a fresh copy for mutable defaults like `[]`).\n3. If not, and there is no default → `missing` error.\n4. If a value is present, it is validated against the type — `None` passes only if the type includes `None`.',
    when: 'Make fields required when your logic cannot work without them (ids, names, amounts). Make them optional when there is a sensible default or the information is genuinely optional (bio, middle name).',
    whenNot: 'Do not make everything optional "to be safe" — that just moves the missing-data problem into your business logic.',
    where: 'Create schemas (mostly required fields), Update schemas (everything optional), query parameters (`limit: int = 10`).',
    explanation: [
      {
        heading: 'The four combinations',
        body: '```python\nusername: str                 # required, cannot be None\nbio: str = ""                 # optional, cannot be None\nage: int | None = None        # optional, may be None\nwebsite: str | None           # REQUIRED, but may be None\n```\n\n`Optional[str]` from `typing` means exactly `str | None` — it does **not** make the field optional. The modern spelling `str | None` (Python 3.10+) avoids that confusion.',
      },
      {
        heading: 'Mutable defaults are safe in Pydantic',
        body: 'In plain Python classes `tags: list = []` is a classic bug (all instances share one list). Pydantic copies the default for each instance, so `tags: list[str] = []` is safe. `Field(default_factory=list)` is also fine and makes the intent explicit.',
      },
    ],
    examples: [
      {
        id: 'required-optional-demo',
        title: 'Required, optional, nullable',
        language: 'python',
        filename: 'required_optional.py',
        description: 'Notice that `website` must be provided even though it can be None.',
        code: `from pydantic import BaseModel, ValidationError


class Profile(BaseModel):
    username: str                 # required, no default
    bio: str = ""                 # optional, default ""
    age: int | None = None        # optional, may be None
    website: str | None           # REQUIRED, but may be None


print(Profile(username="asha", website=None))
print(Profile(username="ravi", bio="Hi!", age=30, website="https://ravi.dev"))

try:
    Profile(bio="no username")
except ValidationError as e:
    print(e)`,
        lineByLine: [
          { lines: '5-8', text: 'The four combinations of required/optional and nullable.' },
          { lines: '11', text: 'Works: username given, website explicitly None, others use defaults.' },
          { lines: '14-17', text: 'Both required fields are missing → two `missing` errors.' },
        ],
        output: `username='asha' bio='' age=None website=None
username='ravi' bio='Hi!' age=30 website='https://ravi.dev'
2 validation errors for Profile
username
  Field required [type=missing, input_value={'bio': 'no username'}, input_type=dict]
    For further information visit https://errors.pydantic.dev/2.14/v/missing
website
  Field required [type=missing, input_value={'bio': 'no username'}, input_type=dict]
    For further information visit https://errors.pydantic.dev/2.14/v/missing`,
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      { mistake: 'Writing `nickname: Optional[str]` and expecting it to be optional.', why: '`Optional` only allows None; without a default the field is still required.', fix: 'Write `nickname: str | None = None`.' },
      { mistake: 'Using `None` as a default for a non-nullable type: `count: int = None`.', why: 'Type checkers complain and the schema lies about the type.', fix: 'Use `count: int | None = None` or a real default like `0`.' },
    ],
    bestPractices: [
      'Use `X | None = None` for "may be omitted and may be null".',
      'Prefer meaningful defaults (`0`, `""`, `[]`) over None when "nothing" has a natural value.',
      'Keep Create schemas strict (required fields) and Update schemas relaxed (all optional).',
    ],
    realWorld: 'A job-application API requires `full_name`, `email` and `resume_url`, but `cover_letter: str | None = None` is optional. The generated docs make it obvious to frontend developers which inputs are mandatory.',
    quiz: [
      { question: 'Is `website: str | None` (no default) required?', options: ['No, because it can be None', 'Yes — it has no default', 'Only in strict mode', 'Only in FastAPI'], answer: 1, explanation: 'Required-ness depends only on whether there is a default.' },
      { question: 'Which declaration is optional AND nullable?', options: ['x: int', 'x: int = 0', 'x: int | None', 'x: int | None = None'], answer: 3, explanation: 'It has a default (optional) and allows None (nullable).' },
      { question: 'What error type does Pydantic report for a missing required field?', options: ['value_error', 'missing', 'type_error', 'none_required'], answer: 1, explanation: 'The `type` key is `missing` and the message is "Field required".' },
    ],
  },
];
