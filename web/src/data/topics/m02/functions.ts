import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: "python-functions",
    moduleId: "m02",
    groupId: "m02-functions",
    title: "Functions, Arguments and Return Values",
    summary: "Package reusable logic in functions: positional and keyword arguments, default values, return values and None - the exact building block of every FastAPI endpoint.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 18,
    prerequisites: ["python-variables-types"],
    related: ["python-args-kwargs", "python-type-hints", "python-decorators"],
    keywords: ["def", "return", "arguments", "parameters", "default value", "keyword argument", "positional argument", "None"],
    learningObjectives: [
      "Define a function with def and call it",
      "Use positional arguments, keyword arguments and default values",
      "Return one or several values, and know that no return means None",
      "Explain how a FastAPI endpoint's arguments and return value map to the HTTP request and response",
    ],
    what: `A **function** is a named, reusable block of code. You *define* it once with \`def\` and *call* it as often as you like.

- **Parameters** are the names in the definition: \`def greet(name):\`
- **Arguments** are the values you pass when calling: \`greet("Ada")\`
- The **return value** is what the function gives back with \`return\`. Without \`return\`, a function returns \`None\`.

(This topic also covers the curriculum bullet *Arguments and return values*.)`,
    why: "Functions let you name a piece of logic, reuse it, and test it on its own. In FastAPI, **every endpoint is a function**: its parameters describe what the request must contain, and its return value becomes the response.",
    how: `1. \`def paginate(items, page=1, size=2):\` defines the function; \`page\` and \`size\` have **defaults**, so they are optional.
2. When you call \`paginate(letters, size=3, page=2)\`, Python matches **positional** arguments by order and **keyword** arguments by name.
3. The body runs with those values as local variables.
4. \`return\` sends a value back to the caller and ends the function immediately.`,
    when: "Whenever you would otherwise copy-paste code, or when a block of logic deserves a name (\"calculate_tax\", \"get_user_or_404\").",
    whenNot: "Do not write giant functions that do everything. If a function needs a comment for each section, split it into smaller functions.",
    where: "Endpoints (`def read_item(item_id: int)`), dependencies (`def get_db()`), helper functions in a service layer, validators in Pydantic models.",
    analogy: "A function is a recipe. The parameters are the ingredient list, the arguments are the actual ingredients you bring today, and the return value is the finished dish.",
    explanation: [
      {
        heading: "Positional vs keyword arguments",
        body: "`paginate(letters, 2)` - positional: matched by order.\n\n`paginate(letters, page=2)` - keyword: matched by name, order does not matter, and the call is self-documenting. Positional arguments must come before keyword ones.",
      },
      {
        heading: "Default values",
        body: "A parameter with a default (`size=2`) is optional. Never use a mutable default like `def f(items=[])` - the same list is shared between calls. Use `items=None` and create the list inside.",
      },
      {
        heading: "Returning several values",
        body: "`return low, high` actually returns a tuple `(low, high)`, which the caller can unpack: `low, high = min_max(nums)`.",
      },
      {
        heading: "Scope",
        body: "Variables created inside a function are **local**: they disappear when the function returns and are invisible outside it.",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `Arguments become request parameters and the return value becomes the JSON response:

\`\`\`python
from fastapi import FastAPI

app = FastAPI()


# Function arguments become request parameters; the return value becomes the response
@app.get("/add")
def add(a: int, b: int = 0):
    return {"result": a + b}
# GET /add?a=2&b=3 -> {"result": 5}
\`\`\`

\`a\` has no default, so it is **required**; \`b=0\` makes it optional - the same rules you just learned, now applied to the URL.`,
      },
    ],
    syntax: `def function_name(required, optional=default):
    ...
    return result`,
    examples: [
      {
        id: "functions-demo",
        title: "Defaults, keyword arguments and return values",
        language: "python",
        filename: "functions.py",
        description: "A greeting, a paginate helper like the ones used for API lists, multiple return values, and a function that returns None.",
        code: `def greet(name):
    return f"Hello, {name}!"

print(greet("Ada"))

# Default values make an argument optional
def paginate(items, page=1, size=2):
    start = (page - 1) * size
    return items[start:start + size]

letters = ["a", "b", "c", "d", "e"]
print(paginate(letters))                 # positional, defaults used
print(paginate(letters, 2))              # page=2
print(paginate(letters, size=3, page=2)) # keyword arguments, any order

# Returning several values (really a tuple)
def min_max(numbers):
    return min(numbers), max(numbers)

low, high = min_max([4, 9, 1])
print(low, high)

# A function without return gives back None
def log(msg):
    print("LOG:", msg)

result = log("saved")
print(result)`,
        output: `Hello, Ada!
['a', 'b']
['c', 'd']
['d', 'e']
1 9
LOG: saved
None`,
        runnable: true,
        lineByLine: [
          {
            lines: "1-2",
            text: "A function with one parameter that returns a string.",
          },
          {
            lines: "7-9",
            text: "`page` and `size` have defaults. The slice `items[start:start + size]` picks one page.",
          },
          {
            lines: "12",
            text: "Only the required argument: defaults page=1, size=2 are used.",
          },
          {
            lines: "13",
            text: "Positional: 2 goes to `page`.",
          },
          {
            lines: "14",
            text: "Keyword arguments in any order: page 2 of size 3 is ['d', 'e'].",
          },
          {
            lines: "17-21",
            text: "Returning two values returns a tuple, unpacked into `low` and `high`.",
          },
          {
            lines: "24-28",
            text: "`log` has no `return`, so `result` is None.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Forgetting `return` and using the result.",
        why: "The function returns None; in FastAPI the response body becomes `null`.",
        fix: "Always `return` the value you want to send back.",
      },
      {
        mistake: "Mutable default arguments: `def add(item, items=[])`.",
        why: "The default list is created once and shared by every call.",
        fix: "Use `items=None` and `if items is None: items = []`.",
      },
      {
        mistake: "Printing instead of returning.",
        why: "`print` writes to the console; the caller (and the HTTP client) gets None.",
        fix: "Return values; use logging for diagnostics.",
      },
    ],
    bestPractices: [
      "Give functions verb names: `get_user`, `create_order`.",
      "Keep functions small and focused on one job.",
      "Use keyword arguments for clarity when calling functions with many parameters.",
      "Add type hints to parameters and return values (see Type Hints).",
    ],
    realWorld: "A pagination helper `paginate(items, page, size)` is written once and reused by `/products`, `/orders` and `/users`. In FastAPI each endpoint declares `page: int = 1, size: int = 20`, and the defaults make the query parameters optional for the frontend.",
    quiz: [
      {
        question: "What does a function return if it has no return statement?",
        options: ["0", "An empty string", "None", "It raises an error"],
        answer: 2,
        explanation: "Python functions return None by default.",
      },
      {
        question: "Given `def f(a, b=5)`, which call is invalid?",
        options: ["f(1)", "f(1, 2)", "f(b=2, a=1)", "f(b=2)"],
        answer: 3,
        explanation: "`a` has no default, so it is required.",
      },
      {
        question: "In a FastAPI endpoint `def add(a: int, b: int = 0)`, what does `b = 0` mean for the client?",
        options: ["b is required", "b is optional and defaults to 0", "b must always be 0", "b is a path parameter"],
        answer: 1,
        explanation: "A default value makes the query parameter optional.",
      },
    ],
    challenge: {
      title: "Discount calculator",
      description: "Write `final_price(price, discount=0.0, tax=0.2)` that applies the discount first, then the tax, and returns the result rounded to 2 decimals. Call it with only a price, and with a 10% discount using a keyword argument.",
      hints: ["Discounted price = price * (1 - discount).", "Then multiply by (1 + tax)."],
      solution: `def final_price(price, discount=0.0, tax=0.2):
    discounted = price * (1 - discount)
    return round(discounted * (1 + tax), 2)

print(final_price(100))                 # 120.0
print(final_price(100, discount=0.1))   # 108.0`,
    },
  },
  {
    id: "python-args-kwargs",
    moduleId: "m02",
    groupId: "m02-functions",
    title: "*args and **kwargs",
    summary: "Accept any number of positional (*args) or keyword (**kwargs) arguments, and unpack lists and dicts into calls - the trick behind decorators and model(**data).",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 12,
    prerequisites: ["python-functions"],
    related: ["python-decorators", "python-dicts-lists"],
    keywords: ["*args", "**kwargs", "unpacking", "splat", "variadic", "**dict"],
    learningObjectives: [
      "Write functions that accept any number of arguments",
      "Unpack lists with * and dicts with ** when calling functions",
      "Merge dicts with {**a, **b}",
    ],
    what: `- \`*args\` in a definition collects **extra positional arguments** into a **tuple**.
- \`**kwargs\` collects **extra keyword arguments** into a **dict**.
- In a *call*, \`*list\` spreads a list into positional arguments and \`**dict\` spreads a dict into keyword arguments.

The names \`args\` and \`kwargs\` are only conventions - the stars do the work.`,
    why: "Some functions must accept \"whatever the caller passes\" - most importantly **decorators**, which wrap any function and forward its arguments. And `**` is how you turn a dict (e.g. parsed JSON) into a function call or a model: `User(**data)`.",
    how: `1. \`def total(*numbers)\` - calling \`total(1, 2, 3)\` sets \`numbers = (1, 2, 3)\`.
2. \`def build_user(name, **extra)\` - calling \`build_user("Ada", age=36)\` sets \`extra = {"age": 36}\`.
3. \`build_user(**{"name": "Linus", "age": 54})\` is the same as \`build_user(name="Linus", age=54)\`.
4. \`{"id": 1, **data}\` copies all keys from \`data\` into a new dict.`,
    when: "Writing wrappers/decorators; building objects from dicts (`Model(**data)`); merging dicts; functions that genuinely take a variable number of items.",
    whenNot: "Do not use `**kwargs` just to avoid naming parameters - explicit parameters are self-documenting, type-checkable, and FastAPI needs them to know what the request contains.",
    where: "Decorators (`def wrapper(*args, **kwargs)`), Pydantic (`Item(**payload)`), SQLAlchemy (`User(**user_in.model_dump())`), merging settings dicts.",
    analogy: "`*args` is a shopping bag: however many items you put in, they all go in one bag. `**kwargs` is a bag of labelled jars. `**dict` in a call is tipping out the labelled jars onto the counter one by one.",
    explanation: [
      {
        heading: "Order of parameters",
        body: "`def f(a, b=1, *args, c, **kwargs)` - regular, default, *args, keyword-only, **kwargs. You will rarely need all of them; `*args, **kwargs` together is the common case.",
      },
      {
        heading: "Merging dicts",
        body: "`merged = {**defaults, **overrides}` - later keys win. Python 3.9+ also has `defaults | overrides`.",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `Turning a validated model into a dict and back:

\`\`\`python
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()


class User(BaseModel):
    name: str
    email: str


@app.post("/users")
def create_user(user: User):
    data = user.model_dump()          # {"name": "Ada", "email": "..."}
    copy = User(**data)               # ** turns dict keys into keyword arguments
    return {"id": 1, **copy.model_dump()}   # ** copies all keys into a new dict
\`\`\`

In real apps the same pattern creates database rows: \`User(**user_in.model_dump())\`.`,
      },
    ],
    syntax: `def f(*args, **kwargs): ...
f(*my_list, **my_dict)
merged = {**a, **b}`,
    examples: [
      {
        id: "args-kwargs-demo",
        title: "Collecting and unpacking arguments",
        language: "python",
        filename: "args_kwargs.py",
        description: "See what *args and **kwargs actually contain, unpack a dict into a call, and forward arguments through a wrapper.",
        code: `def total(*numbers):
    print("numbers is a", type(numbers).__name__, numbers)
    return sum(numbers)

print(total(1, 2, 3))

def build_user(name, **extra):
    print("extra is a", type(extra).__name__, extra)
    return {"name": name, **extra}

print(build_user("Ada", age=36, role="admin"))

# Unpacking works the other way round too
data = {"name": "Linus", "age": 54}
print(build_user(**data))

nums = [5, 10]
print(total(*nums))

# A wrapper that forwards everything unchanged (used by decorators)
def call_and_log(func, *args, **kwargs):
    print(f"calling {func.__name__} with args={args} kwargs={kwargs}")
    return func(*args, **kwargs)

print(call_and_log(build_user, "Grace", team="navy"))`,
        output: `numbers is a tuple (1, 2, 3)
6
extra is a dict {'age': 36, 'role': 'admin'}
{'name': 'Ada', 'age': 36, 'role': 'admin'}
extra is a dict {'age': 54}
{'name': 'Linus', 'age': 54}
numbers is a tuple (5, 10)
15
calling build_user with args=('Grace',) kwargs={'team': 'navy'}
extra is a dict {'team': 'navy'}
{'name': 'Grace', 'team': 'navy'}`,
        runnable: true,
        lineByLine: [
          {
            lines: "1-3",
            text: "`*numbers` gathers all positional arguments into a tuple.",
          },
          {
            lines: "7-9",
            text: "`**extra` gathers unknown keyword arguments into a dict; `{\"name\": name, **extra}` merges them into one dict.",
          },
          {
            lines: "14-15",
            text: "`**data` spreads the dict into `name=\"Linus\", age=54`.",
          },
          {
            lines: "17-18",
            text: "`*nums` spreads the list into positional arguments 5 and 10.",
          },
          {
            lines: "21-23",
            text: "A wrapper that forwards *anything* to another function - the core of every decorator.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Passing a dict without `**`: `build_user(data)`.",
        why: "The whole dict becomes the single `name` argument.",
        fix: "Use `build_user(**data)`.",
      },
      {
        mistake: "`**data` with keys that are not parameters.",
        why: "TypeError: unexpected keyword argument.",
        fix: "Make sure the dict keys match the parameter names (Pydantic models help).",
      },
      {
        mistake: "Hiding all parameters behind **kwargs in an endpoint.",
        why: "FastAPI cannot see them, so they are not parsed, validated or documented.",
        fix: "Declare explicit, typed parameters.",
      },
    ],
    bestPractices: [
      "Use `*args, **kwargs` in wrappers so they work with any function.",
      "Prefer explicit parameters in normal functions.",
      "Use `{**a, **b}` to merge dicts without mutating either.",
    ],
    realWorld: "A CRUD service does `db_user = User(**user_in.model_dump(exclude={\"password\"}), hashed_password=hash(pw))` - one line that copies every validated field from the request into a database object.",
    quiz: [
      {
        question: "Inside `def f(*args)`, what type is `args`?",
        options: ["list", "tuple", "dict", "set"],
        answer: 1,
        explanation: "Extra positional arguments are collected into a tuple.",
      },
      {
        question: "What does `f(**{\"x\": 1, \"y\": 2})` mean?",
        options: ["f({\"x\":1,\"y\":2})", "f(x=1, y=2)", "f(1, 2) always", "A syntax error"],
        answer: 1,
        explanation: "`**` unpacks the dict into keyword arguments.",
      },
      {
        question: "What is `{**{\"a\": 1, \"b\": 2}, **{\"b\": 3}}`?",
        options: ["{\"a\": 1, \"b\": 2}", "{\"a\": 1, \"b\": 3}", "Error: duplicate key", "{\"b\": 3}"],
        answer: 1,
        explanation: "Later keys overwrite earlier ones.",
      },
    ],
  },
  {
    id: "python-lambda",
    moduleId: "m02",
    groupId: "m02-functions",
    title: "Lambda Functions",
    summary: "Write tiny anonymous functions inline - mostly as the key for sorting, min and max.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 8,
    prerequisites: ["python-functions"],
    related: ["python-comprehensions", "python-decorators"],
    keywords: ["lambda", "anonymous function", "sorted key", "map", "filter"],
    learningObjectives: [
      "Write a lambda expression and know its limits",
      "Use a lambda as the key for sorted, min and max",
      "Know when a def or a comprehension is clearer",
    ],
    what: "A **lambda** is a small function without a name, written in one expression: `lambda x: x * x`. It can take arguments but can only contain a single expression, whose value is returned automatically.",
    why: "Some functions need *another function* as an argument - e.g. `sorted(items, key=...)` needs to know what to sort by. Defining a full `def` for a one-off `p[\"price\"]` is noisy; a lambda keeps it inline.",
    how: "`lambda p: p[\"price\"]` is equivalent to `def _(p): return p[\"price\"]`. `sorted` calls it once per item and sorts by the returned value.",
    when: "As a short key or callback: `sorted(..., key=lambda ...)`, `max(..., key=...)`, `default_factory=lambda: ...` in Pydantic/dataclasses.",
    whenNot: "When the logic is longer than one simple expression, needs a name, or is reused - write a `def`. Do not assign lambdas to variables (`square = lambda x: ...`) in real code; style guides prefer `def`. For filtering/mapping, comprehensions are usually clearer.",
    where: "Sorting API results, `Field(default_factory=lambda: datetime.now(UTC))` in Pydantic models, small callbacks.",
    analogy: "A sticky note with a one-line instruction (\"sort by price\") instead of writing a full recipe card.",
    explanation: [
      {
        heading: "Lambda vs def",
        body: `\`\`\`python
by_price = lambda p: p["price"]     # works, but discouraged

def by_price(p):                     # preferred when it needs a name
    return p["price"]
\`\`\``,
      },
      {
        heading: "default_factory in models",
        body: "Pydantic's `Field(default_factory=list)` or `Field(default_factory=lambda: {\"theme\": \"dark\"})` creates a **fresh** default for every object - avoiding the shared-mutable-default bug.",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `Sorting before returning:

\`\`\`python
from fastapi import FastAPI

app = FastAPI()
scores = [{"player": "ada", "points": 30}, {"player": "linus", "points": 45}]


@app.get("/leaderboard")
def leaderboard():
    return sorted(scores, key=lambda s: s["points"], reverse=True)
\`\`\`

\`GET /leaderboard\` returns linus (45) before ada (30).`,
      },
    ],
    syntax: "lambda arguments: expression",
    examples: [
      {
        id: "lambda-demo",
        title: "Lambdas as sort keys",
        language: "python",
        filename: "lambda_demo.py",
        description: "Sort and pick products by price, and compare filter+lambda with a comprehension.",
        code: `square = lambda x: x * x          # same as: def square(x): return x * x
print(square(7))

products = [
    {"name": "Keyboard", "price": 49.0},
    {"name": "Mouse", "price": 19.5},
    {"name": "Monitor", "price": 189.0},
]

# Most common use: a "key" function for sorting / min / max
cheapest_first = sorted(products, key=lambda p: p["price"])
print([p["name"] for p in cheapest_first])

most_expensive = max(products, key=lambda p: p["price"])
print(most_expensive["name"])

# filter / map (a comprehension is usually clearer)
cheap = list(filter(lambda p: p["price"] < 50, products))
print([p["name"] for p in cheap])
print([p["name"] for p in products if p["price"] < 50])`,
        output: `49
['Mouse', 'Keyboard', 'Monitor']
Monitor
['Keyboard', 'Mouse']
['Keyboard', 'Mouse']`,
        runnable: true,
        lineByLine: [
          {
            lines: "1-2",
            text: "A lambda bound to a name, only to show that it is a normal function.",
          },
          {
            lines: "11-12",
            text: "`key=lambda p: p[\"price\"]` tells `sorted` to compare prices.",
          },
          {
            lines: "14-15",
            text: "`max` with a key returns the whole dict with the highest price.",
          },
          {
            lines: "18-20",
            text: "`filter` + lambda and a comprehension give the same result; the comprehension is easier to read.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Trying to write statements in a lambda (`lambda x: return x`).",
        why: "A lambda body must be a single expression.",
        fix: "Use `def` for anything more complex.",
      },
      {
        mistake: "Passing `key=p[\"price\"]` instead of a function.",
        why: "That evaluates immediately (and `p` is undefined).",
        fix: "`key=lambda p: p[\"price\"]`.",
      },
    ],
    bestPractices: [
      "Use lambdas only for short, obvious, one-off functions.",
      "Prefer comprehensions over `map`/`filter` with lambdas.",
      "Consider `operator.itemgetter(\"price\")` as an alternative sort key.",
    ],
    realWorld: "An endpoint returns the top 5 most-viewed articles: `sorted(articles, key=lambda a: a[\"views\"], reverse=True)[:5]` - one line instead of a custom sorting function.",
    quiz: [
      {
        question: "What does `(lambda x, y: x + y)(2, 3)` return?",
        options: ["5", "(2, 3)", "None", "An error"],
        answer: 0,
        explanation: "The lambda is called immediately with 2 and 3 and returns their sum.",
      },
      {
        question: "What is the most common use of lambda in everyday Python?",
        options: ["Defining classes", "As a key for sorted/min/max", "Replacing all functions", "Async code"],
        answer: 1,
        explanation: "Key functions for sorting and selection are the classic use case.",
      },
      {
        question: "Which can a lambda NOT contain?",
        options: [
          "An arithmetic expression",
          "A conditional expression (a if c else b)",
          "Multiple statements",
          "A function call",
        ],
        answer: 2,
        explanation: "A lambda is limited to a single expression.",
      },
    ],
  },
  {
    id: "python-decorators",
    moduleId: "m02",
    groupId: "m02-functions",
    title: "Decorators",
    summary: "Build a decorator from scratch, then see that @app.get(\"/path\") is simply a decorator that registers your function as a route handler.",
    kind: "pattern",
    difficulty: "beginner",
    estimatedMinutes: 25,
    prerequisites: ["python-functions", "python-args-kwargs"],
    related: ["what-is-an-endpoint", "python-lambda"],
    keywords: ["decorator", "@", "wrapper", "functools.wraps", "higher-order function", "@app.get", "route registration"],
    learningObjectives: [
      "Explain that functions are objects that can be passed and returned",
      "Write a wrapping decorator with functools.wraps",
      "Write a decorator that takes arguments",
      "Explain precisely what @app.get(\"/path\") does",
    ],
    what: `A **decorator** is a function that takes a function and returns a function (usually a modified or registered version of it). The \`@\` syntax applies it:

\`\`\`python
@timer
def slow_add(a, b): ...
\`\`\`
is exactly the same as \`slow_add = timer(slow_add)\`.`,
    why: "Decorators add behaviour *around* a function (timing, logging, caching, permission checks) or *register* a function somewhere, without changing the function's own code. FastAPI uses them for its most visible feature: `@app.get(\"/items\")`.",
    how: `1. In Python, **functions are objects**: you can pass them as arguments and return them.
2. A decorator receives the original function \`func\`.
3. It either defines an inner \`wrapper(*args, **kwargs)\` that does extra work and calls \`func(*args, **kwargs)\`, and returns \`wrapper\` - **or** it stores \`func\` somewhere (a registry) and returns it unchanged.
4. A decorator **with arguments** (\`@get("/hello")\`) is a function that *returns* a decorator: \`get("/hello")\` runs first and returns \`register\`, which then receives the function.`,
    when: "For cross-cutting behaviour you want on many functions (logging, timing, retries, caching), and for registration (routes, event handlers, CLI commands).",
    whenNot: "Do not hide important business logic inside decorators - readers may not notice it. In FastAPI, prefer **dependencies** (m08) over custom decorators for things like auth, because dependencies integrate with validation and docs.",
    where: "`@app.get`, `@app.post`, `@router.put` (route registration), `@field_validator` in Pydantic, `@pytest.fixture`, `@functools.lru_cache` (caching settings), `@property` in classes.",
    analogy: "Gift wrapping: the present (your function) is unchanged, but the wrapping adds something around it. A registering decorator is more like a receptionist writing your name in the guest book - you walk in unchanged, but now the building knows where to find you.",
    explanation: [
      {
        heading: "Why functools.wraps?",
        body: "Without it, the decorated function's `__name__` becomes `wrapper` and its docstring is lost. `@functools.wraps(func)` copies the metadata, which also keeps tools (and FastAPI's docs) seeing the right name and signature.",
      },
      {
        heading: "Decorators with arguments = three levels",
        body: `\`\`\`text
get("/hello")      -> returns register
register(hello)    -> stores hello, returns hello
\`\`\`
So \`@get("/hello")\` above \`def hello\` is \`hello = get("/hello")(hello)\`.`,
      },
      {
        heading: "What @app.get really does",
        body: "`app.get(\"/hello\")` returns a decorator. That decorator records *\"GET /hello -> call hello()\"* in the app's route table (plus the function's parameters and type hints) and returns your function **unchanged**. When a request arrives, FastAPI looks up the route table and calls your function. Your function is still a normal function you can call in tests.",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `Both spellings below register a route:

\`\`\`python
from fastapi import FastAPI

app = FastAPI()


@app.get("/hello")          # app.get("/hello") returns a decorator...
def hello():                # ...which registers hello() as the GET /hello handler
    return {"message": "Hello"}


# Exactly the same thing, written without the @ syntax:
def bye():
    return {"message": "Bye"}

app.get("/bye")(bye)
\`\`\`

The second form proves there is no magic: \`app.get("/bye")\` returns a decorator, which is then called with \`bye\`.`,
      },
    ],
    visual: {
      type: "sequence",
      title: "What @app.get(\"/hello\") does at import time and at request time",
      caption: "Registration happens once when the module is imported; lookup happens on every request.",
      actors: [
        {
          id: "py",
          label: "Python (import)",
          icon: "FileCode",
          color: "amber",
        },
        {
          id: "app",
          label: "app (route table)",
          icon: "Zap",
          color: "emerald",
        },
        {
          id: "client",
          label: "Client",
          icon: "Globe",
          color: "sky",
        },
        {
          id: "fn",
          label: "hello()",
          icon: "FunctionSquare",
          color: "violet",
        },
      ],
      steps: [
        {
          from: "py",
          to: "app",
          label: "app.get(\"/hello\")",
          detail: "Python evaluates the expression after @ first. app.get(\"/hello\") returns a decorator function.",
        },
        {
          from: "py",
          to: "app",
          label: "decorator(hello)",
          detail: "Python calls the decorator with the function defined below it. FastAPI records GET /hello -> hello, plus its parameters and type hints.",
          payload: "routes: [GET /hello -> hello]",
        },
        {
          from: "app",
          to: "py",
          label: "return hello",
          detail: "The decorator returns the same function, so the name hello still refers to your normal function.",
        },
        {
          from: "client",
          to: "app",
          label: "GET /hello",
          detail: "Later, at runtime, a request arrives. FastAPI searches its route table and finds the match.",
        },
        {
          from: "app",
          to: "fn",
          label: "call hello()",
          detail: "FastAPI calls your function with the parsed parameters.",
        },
        {
          from: "fn",
          to: "client",
          label: "200 {\"message\":\"Hello\"}",
          detail: "The returned dict is converted to JSON and sent back.",
          payload: "{\"message\": \"Hello\"}",
        },
      ],
    },
    syntax: `def decorator(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        # before
        result = func(*args, **kwargs)
        # after
        return result
    return wrapper

@decorator
def my_function(): ...`,
    examples: [
      {
        id: "decorators-from-scratch",
        title: "A timing decorator and a mini @get router",
        language: "python",
        filename: "decorators.py",
        description: "Step 1: pass functions around. Step 2: a wrapping decorator. Step 3: a registering decorator with an argument - a miniature version of FastAPI's @app.get.",
        code: `import functools
import time

# 1) Functions are objects: you can pass them around
def shout(text):
    return text.upper()

def apply(func, value):
    return func(value)

print(apply(shout, "hi"))

# 2) A decorator = a function that takes a function and returns a new one
def timer(func):
    @functools.wraps(func)            # keep the original name/docstring
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)
        elapsed = time.perf_counter() - start
        print(f"{func.__name__} took {elapsed:.3f}s")
        return result
    return wrapper

@timer                                 # same as: slow_add = timer(slow_add)
def slow_add(a, b):
    time.sleep(0.1)
    return a + b

print(slow_add(2, 3))

# 3) A decorator WITH arguments that REGISTERS functions - like @app.get
routes = {}

def get(path):
    def register(func):
        routes[("GET", path)] = func   # remember which function handles the path
        return func                    # return it unchanged
    return register

@get("/hello")
def hello():
    return {"message": "Hello"}

print(routes)
handler = routes[("GET", "/hello")]
print(handler())`,
        output: `HI
slow_add took 0.100s
5
{('GET', '/hello'): <function hello at 0x7f5f79705bc0>}
{'message': 'Hello'}`,
        outputNote: "The memory address (0x7f...) and the exact timing differ on every run.",
        runnable: true,
        lineByLine: [
          {
            lines: "5-11",
            text: "`apply` receives a function as an argument and calls it - functions are ordinary objects.",
          },
          {
            lines: "14-22",
            text: "`timer` takes `func`, defines `wrapper` that measures time around the real call, and returns `wrapper`.",
          },
          {
            lines: "15",
            text: "`functools.wraps` keeps `slow_add`'s real name, so the message says \"slow_add\", not \"wrapper\".",
          },
          {
            lines: "24-27",
            text: "`@timer` replaces `slow_add` with the timed wrapper.",
          },
          {
            lines: "32-38",
            text: "`get(path)` returns `register`. `register` stores the function in `routes` under (\"GET\", path) and returns it unchanged.",
          },
          {
            lines: "40-42",
            text: "`@get(\"/hello\")` registers `hello` - just like `@app.get` in FastAPI.",
          },
          {
            lines: "44-46",
            text: "Our \"router\" looks up the handler for GET /hello and calls it.",
          },
        ],
        executionSteps: [
          "Python defines `timer` and `get` (nothing runs yet).",
          "At `@timer`, Python calls `timer(slow_add)` and rebinds `slow_add` to the returned wrapper.",
          "At `@get(\"/hello\")`, Python calls `get(\"/hello\")`, gets `register`, then calls `register(hello)`, which stores it in `routes`.",
          "`slow_add(2, 3)` actually calls `wrapper(2, 3)`, which times the real function and prints the duration.",
          "The lookup `routes[(\"GET\", \"/hello\")]` returns `hello`, and calling it returns the dict.",
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Forgetting to `return wrapper` (or to return the result inside wrapper).",
        why: "The decorated name becomes None, or every call returns None.",
        fix: "Return the wrapper from the decorator, and `return func(*args, **kwargs)` inside it.",
      },
      {
        mistake: "Writing `@app.get` without parentheses.",
        why: "`app.get` needs the path; without calling it, your function is passed as the path.",
        fix: "`@app.get(\"/items\")`.",
      },
      {
        mistake: "Omitting functools.wraps on decorators around FastAPI endpoints.",
        why: "FastAPI inspects the signature to find parameters; a bare `wrapper(*args, **kwargs)` hides them.",
        fix: "Use `@functools.wraps(func)`, or better, use FastAPI dependencies instead of custom decorators.",
      },
    ],
    bestPractices: [
      "Always use `functools.wraps` in wrapping decorators.",
      "Keep decorators generic with `*args, **kwargs`.",
      "In FastAPI, use dependencies for auth/DB sessions rather than custom decorators.",
    ],
    realWorld: "A codebase uses `@functools.lru_cache` on `get_settings()` so environment variables are read only once, `@app.get`/`@router.post` for every route, and a custom `@retry(times=3)` decorator around calls to a flaky payment API.",
    quiz: [
      {
        question: "`@timer` above `def f(): ...` is equivalent to:",
        options: ["f = timer", "f = timer(f)", "timer = f(timer)", "f(timer)"],
        answer: 1,
        explanation: "The decorator receives the function and its return value replaces the name.",
      },
      {
        question: "What does `app.get(\"/hello\")` return?",
        options: ["The JSON response", "A decorator that registers a function for GET /hello", "A list of routes", "None"],
        answer: 1,
        explanation: "It returns a decorator; that decorator registers the function and returns it.",
      },
      {
        question: "Why use functools.wraps?",
        options: [
          "To make the function faster",
          "To preserve the original function's name, docstring and signature",
          "To make it async",
          "It is required syntax",
        ],
        answer: 1,
        explanation: "wraps copies metadata from the wrapped function to the wrapper.",
      },
      {
        question: "After `@app.get(\"/hello\")`, can you still call `hello()` directly in a test?",
        options: [
          "No, it became a route object",
          "Yes, FastAPI returns the original function",
          "Only with await",
          "Only via HTTP",
        ],
        answer: 1,
        explanation: "FastAPI's route decorator returns your function unchanged.",
      },
    ],
    challenge: {
      title: "A logging decorator",
      description: "Write a decorator `log_calls` that prints `calling <name> with <args> <kwargs>` before calling the function and `<name> returned <result>` after. Apply it to `def multiply(a, b): return a * b` and call `multiply(3, b=4)`.",
      hints: [
        "The wrapper needs `*args, **kwargs`.",
        "Use `func.__name__` for the name.",
        "Do not forget `functools.wraps`.",
      ],
      solution: `import functools

def log_calls(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        print(f"calling {func.__name__} with {args} {kwargs}")
        result = func(*args, **kwargs)
        print(f"{func.__name__} returned {result}")
        return result
    return wrapper

@log_calls
def multiply(a, b):
    return a * b

multiply(3, b=4)
# calling multiply with (3,) {'b': 4}
# multiply returned 12`,
    },
  },
  {
    id: "python-classes-oop",
    moduleId: "m02",
    groupId: "m02-functions",
    title: "Classes and Objects",
    summary: "Define your own types with class, create objects, and use __init__, self, attributes and methods - the foundation of Pydantic models.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 18,
    prerequisites: ["python-functions"],
    related: ["python-oop-fundamentals", "python-type-hints"],
    keywords: ["class", "object", "instance", "__init__", "self", "attribute", "method", "__repr__"],
    learningObjectives: [
      "Define a class with __init__, attributes and methods",
      "Create instances and call their methods",
      "Explain self, and the difference between class and instance attributes",
    ],
    what: `A **class** is a blueprint for creating objects. An **object** (or **instance**) is one concrete thing built from that blueprint.

- **Attributes** are data stored on the object (\`account.balance\`).
- **Methods** are functions defined in the class that work on the object (\`account.deposit(50)\`).
- \`__init__\` is the method that runs when you create an object; it sets the starting attributes.
- \`self\` is the object the method is working on.`,
    why: "Classes keep data and the behaviour that belongs to it together. In FastAPI almost everything is an object: the `app`, the `request`, every **Pydantic model** (`class Item(BaseModel)`) and every **SQLAlchemy model** (`class User(Base)`).",
    how: `1. \`class BankAccount:\` defines the blueprint.
2. \`BankAccount("Ada")\` creates a new empty object and calls \`__init__(self=<new object>, owner="Ada")\`.
3. \`__init__\` stores values with \`self.owner = owner\`.
4. \`a.deposit(50)\` is turned by Python into \`BankAccount.deposit(a, 50)\` - that is where \`self\` comes from.`,
    when: "When several values and the operations on them belong together (a user with a name and an email; a cart with items and a total method), or when a library asks you to subclass one of its classes (BaseModel, DeclarativeBase).",
    whenNot: "Do not create a class just to hold a single function - a plain function is simpler. For plain data containers without behaviour, a dataclass or a Pydantic model saves you writing `__init__` by hand.",
    where: "Pydantic request/response models, SQLAlchemy table models, service classes (`class UserService`), the `FastAPI()` app object itself.",
    analogy: "A class is a cookie cutter; each object is a cookie. All cookies share the shape (attributes and methods), but each can have different icing (attribute values).",
    explanation: [
      {
        heading: "Class attributes vs instance attributes",
        body: "`bank_name = \"PyBank\"` inside the class body is shared by all instances. `self.balance = ...` inside `__init__` belongs to each object separately.",
      },
      {
        heading: "Special (dunder) methods",
        body: "Methods with double underscores customise built-in behaviour: `__init__` (creation), `__repr__` (how it prints), `__eq__` (==), `__len__` (len()). Pydantic models implement these for you.",
      },
      {
        heading: "Dataclasses: less boilerplate",
        body: `\`\`\`python
from dataclasses import dataclass

@dataclass
class Point:
    x: int
    y: int
\`\`\`
The decorator generates \`__init__\`, \`__repr__\` and \`__eq__\` from the annotated fields - the same idea Pydantic builds on, plus validation.`,
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `A Pydantic model is a class; FastAPI builds an *object* of it from the request JSON:

\`\`\`python
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()


class Book(BaseModel):          # a class describing the shape of the data
    title: str
    pages: int


@app.post("/books")
def create_book(book: Book):    # FastAPI creates a Book object from the JSON body
    return {"title": book.title, "is_long": book.pages > 500}
\`\`\`

\`POST /books {"title": "Dune", "pages": 612}\` -> \`{"title": "Dune", "is_long": true}\`. You access fields as attributes: \`book.title\`.`,
      },
    ],
    syntax: `class Name:
    def __init__(self, value):
        self.value = value

    def method(self):
        return self.value

obj = Name(42)
obj.method()`,
    examples: [
      {
        id: "classes-bank-account",
        title: "A BankAccount class",
        language: "python",
        filename: "classes.py",
        description: "Define a class with a class attribute, instance attributes, a method with validation, and a readable __repr__.",
        code: `class BankAccount:
    bank_name = "PyBank"                 # class attribute: shared by all objects

    def __init__(self, owner: str, balance: float = 0.0):
        self.owner = owner               # instance attributes: one per object
        self.balance = balance

    def deposit(self, amount: float) -> float:
        if amount <= 0:
            raise ValueError("amount must be positive")
        self.balance += amount
        return self.balance

    def __repr__(self) -> str:
        return f"BankAccount(owner={self.owner!r}, balance={self.balance})"


a = BankAccount("Ada")                    # create an object (an instance)
b = BankAccount("Linus", 100)

a.deposit(50)
print(a)
print(b)
print(a.owner, a.balance, a.bank_name)
print(isinstance(a, BankAccount), type(a).__name__)`,
        output: `BankAccount(owner='Ada', balance=50.0)
BankAccount(owner='Linus', balance=100)
Ada 50.0 PyBank
True BankAccount`,
        runnable: true,
        lineByLine: [
          {
            lines: "2",
            text: "Class attribute: shared by every BankAccount.",
          },
          {
            lines: "4-6",
            text: "`__init__` runs on creation; `self.owner` and `self.balance` are stored on the new object. `balance` defaults to 0.0.",
          },
          {
            lines: "8-12",
            text: "A method: validates the amount, changes this object's balance, returns the new balance.",
          },
          {
            lines: "14-15",
            text: "`__repr__` controls what `print(obj)` shows.",
          },
          {
            lines: "18-19",
            text: "Two independent objects created from the same class.",
          },
          {
            lines: "21-25",
            text: "Calling a method, printing objects, reading attributes and checking the type.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Forgetting `self` as the first method parameter.",
        why: "TypeError: method takes 0 positional arguments but 1 was given.",
        fix: "Always write `def method(self, ...)`.",
      },
      {
        mistake: "Writing `balance = amount` instead of `self.balance = amount`.",
        why: "That creates a local variable that disappears when the method returns.",
        fix: "Store state on `self`.",
      },
      {
        mistake: "Putting a mutable list as a class attribute (`items = []`).",
        why: "All instances share the same list.",
        fix: "Create it in `__init__`: `self.items = []`.",
      },
    ],
    bestPractices: [
      "Use CamelCase for class names, snake_case for methods and attributes.",
      "Initialise all attributes in `__init__`.",
      "Add a `__repr__` for easier debugging (dataclasses and Pydantic do it for you).",
    ],
    realWorld: "A `ShoppingCart` class holds `self.items` and methods `add(product, qty)` and `total()`. The FastAPI endpoint `POST /cart/items` builds a cart for the current user, calls `cart.add(...)`, and returns `{\"total\": cart.total()}`.",
    quiz: [
      {
        question: "What is `self` in a method?",
        options: [
          "The class itself",
          "The object the method was called on",
          "A global variable",
          "A keyword that must be imported",
        ],
        answer: 1,
        explanation: "Python passes the instance as the first argument, conventionally named self.",
      },
      {
        question: "When does `__init__` run?",
        options: [
          "When the class is defined",
          "When an object is created",
          "When the program ends",
          "Only when called manually",
        ],
        answer: 1,
        explanation: "`ClassName(...)` creates an object and calls `__init__` on it.",
      },
      {
        question: "In FastAPI, `def create(book: Book)` where Book is a Pydantic model. What is `book`?",
        options: ["A JSON string", "A dict", "An instance of the Book class", "The class itself"],
        answer: 2,
        explanation: "FastAPI parses the JSON body into a Book object, so you use `book.title`.",
      },
    ],
  },
  {
    id: "python-oop-fundamentals",
    moduleId: "m02",
    groupId: "m02-functions",
    title: "OOP Fundamentals: Inheritance, Encapsulation, Polymorphism",
    summary: "Reuse and extend classes with inheritance and super(), protect internal state, and treat different objects through one interface - the patterns behind Pydantic model hierarchies.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 20,
    prerequisites: ["python-classes-oop"],
    related: ["python-type-hints", "python-decorators"],
    keywords: ["inheritance", "subclass", "super()", "override", "polymorphism", "encapsulation", "@property", "abstraction", "MRO"],
    learningObjectives: [
      "Create a subclass that inherits and overrides behaviour",
      "Call the parent implementation with super()",
      "Use a leading underscore and @property for encapsulation",
      "Explain polymorphism and recognise it in FastAPI/Pydantic code",
    ],
    what: `**Object-oriented programming (OOP)** organises code around objects. Four ideas matter:
- **Inheritance** - a *subclass* gets all attributes and methods of its *parent* class and can add or change some (\`class Dog(Animal)\`).
- **Encapsulation** - keep internal details hidden behind methods/properties so outside code cannot break them.
- **Polymorphism** - different classes offer the same method name, so code can call \`pet.speak()\` without caring which kind of pet it is.
- **Abstraction** - expose a simple interface and hide the complex parts.`,
    why: "Inheritance removes duplication: FastAPI apps commonly define `UserBase` with shared fields, then `UserCreate(UserBase)` adds a password and `UserPublic(UserBase)` adds an id. Every Pydantic model inherits from `BaseModel`, every SQLAlchemy model from `Base`, every custom error from `Exception`.",
    how: `1. \`class Dog(Animal):\` - Python looks up attributes on \`Dog\` first, then on \`Animal\`, then on \`object\` (the *method resolution order*, MRO).
2. Defining \`speak\` in \`Dog\` **overrides** \`Animal.speak\`.
3. \`super().speak()\` calls the parent version, so you extend instead of copy.
4. A leading underscore (\`self._sound_count\`) marks an attribute as internal. \`@property\` exposes it read-only.`,
    when: "Use inheritance when the subclass truly **is a** kind of the parent (UserCreate is a kind of UserBase). Use it whenever a framework asks you to subclass its base class.",
    whenNot: "Avoid deep inheritance trees (more than 2-3 levels) - they get hard to follow. If one class just *uses* another (a service *has a* repository), use composition: store it as an attribute instead of inheriting.",
    where: "Pydantic model hierarchies (Base/Create/Update/Public), custom exceptions (`class NotFoundError(AppError)`), SQLAlchemy models inheriting `Base`, abstract repository interfaces in larger apps (m17).",
    analogy: "A family recipe book. The child copies the parent's recipes (inheritance), changes a few to their taste (overriding), keeps the secret sauce recipe locked away (encapsulation), and at a party anyone can say \"bring a dish\" and each person brings their own (polymorphism).",
    explanation: [
      {
        heading: "Inheritance and super()",
        body: "`super().speak()` runs the parent's method. In `__init__`, use `super().__init__(...)` so the parent sets up its own attributes.",
      },
      {
        heading: "Encapsulation in Python",
        body: "Python has no truly private attributes. Conventions: `_name` = internal, do not use from outside; `__name` = name-mangled to avoid clashes in subclasses. `@property` lets you expose computed or read-only values with attribute syntax (`rex.times_spoken`).",
      },
      {
        heading: "Polymorphism",
        body: "The loop `for pet in pets: pet.speak()` works for Dogs, Cats and anything else with a `speak` method. FastAPI does the same with response classes: `JSONResponse`, `HTMLResponse` and `StreamingResponse` are all `Response` objects.",
      },
      {
        heading: "Composition over inheritance",
        body: `\`\`\`python
class UserService:
    def __init__(self, repo):
        self.repo = repo      # has-a, not is-a
\`\`\`
This is how services and repositories are wired together in larger FastAPI apps.`,
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `The classic model hierarchy - shared fields defined once:

\`\`\`python
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()


class UserBase(BaseModel):          # shared fields
    username: str
    email: str


class UserCreate(UserBase):         # inherits username + email, adds password
    password: str


class UserPublic(UserBase):         # inherits username + email, adds id
    id: int


@app.post("/users", response_model=UserPublic)
def create_user(user: UserCreate):
    return UserPublic(id=1, username=user.username, email=user.email)
\`\`\`

The response contains username, email and id but **never the password**, because UserPublic does not inherit from UserCreate.`,
      },
    ],
    syntax: `class Child(Parent):
    def method(self):
        result = super().method()
        ...`,
    examples: [
      {
        id: "oop-animals",
        title: "Inheritance, overriding, @property and polymorphism",
        language: "python",
        filename: "oop.py",
        description: "Animal is the parent class; Dog and Cat override speak() but reuse the parent's counting logic via super().",
        code: `class Animal:
    def __init__(self, name: str):
        self.name = name
        self._sound_count = 0            # leading _ = "internal, please don't touch"

    def speak(self) -> str:
        self._sound_count += 1
        return "..."

    @property
    def times_spoken(self) -> int:       # read-only access to internal state
        return self._sound_count


class Dog(Animal):                       # inheritance: Dog IS an Animal
    def speak(self) -> str:              # overriding a method
        super().speak()                  # reuse the parent's logic
        return "Woof"


class Cat(Animal):
    def speak(self) -> str:
        super().speak()
        return "Meow"


pets = [Dog("Rex"), Cat("Tom"), Animal("Generic")]
for pet in pets:                         # polymorphism: same call, different behaviour
    print(pet.name, "says", pet.speak())

rex = pets[0]
rex.speak()
print("Rex spoke", rex.times_spoken, "times")
print(isinstance(rex, Animal), issubclass(Dog, Animal))
print([cls.__name__ for cls in Dog.__mro__])`,
        output: `Rex says Woof
Tom says Meow
Generic says ...
Rex spoke 2 times
True True
['Dog', 'Animal', 'object']`,
        runnable: true,
        lineByLine: [
          {
            lines: "2-4",
            text: "The parent stores a name and an internal counter (underscore = internal).",
          },
          {
            lines: "6-8",
            text: "The base `speak` increments the counter and returns a generic sound.",
          },
          {
            lines: "10-12",
            text: "`@property` exposes the counter read-only as `obj.times_spoken`.",
          },
          {
            lines: "15-18",
            text: "`Dog` inherits from `Animal`, overrides `speak`, and calls `super().speak()` so the counter still works.",
          },
          {
            lines: "27-29",
            text: "Polymorphism: one loop, one method name, three different behaviours.",
          },
          {
            lines: "31-33",
            text: "Rex spoke once in the loop and once here: 2 times.",
          },
          {
            lines: "34-35",
            text: "`isinstance` and `issubclass` confirm the relationship; `__mro__` shows the lookup order Dog -> Animal -> object.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Overriding `__init__` without calling `super().__init__()`.",
        why: "Parent attributes are never set, causing AttributeError later.",
        fix: "Call `super().__init__(...)` first in the child's `__init__`.",
      },
      {
        mistake: "Inheriting just to reuse one method.",
        why: "Creates a misleading \"is-a\" relationship and tight coupling.",
        fix: "Use composition or a helper function.",
      },
      {
        mistake: "Making the input model inherit from the output model that includes secret fields.",
        why: "Secrets (password hashes) can leak into responses.",
        fix: "Share only safe fields in a Base model; keep secrets in separate subclasses.",
      },
    ],
    bestPractices: [
      "Use a shared Base model + specific Create/Update/Public models in FastAPI.",
      "Prefer composition for \"has-a\" relationships.",
      "Keep inheritance shallow.",
      "Use `@property` for computed, read-only values.",
    ],
    realWorld: "A SaaS API defines `class AppError(Exception)` with subclasses `NotFoundError`, `PermissionDeniedError` and `ConflictError`. One FastAPI exception handler for `AppError` (polymorphism!) turns any of them into the right JSON error response.",
    quiz: [
      {
        question: "What does `super().speak()` do inside `Dog.speak`?",
        options: ["Calls Dog.speak recursively", "Calls Animal.speak", "Creates a new Animal", "Nothing"],
        answer: 1,
        explanation: "super() delegates to the parent class in the MRO.",
      },
      {
        question: "Which is an example of polymorphism?",
        options: [
          "Using _private names",
          "Calling pet.speak() on different pet types",
          "Defining __init__",
          "Importing a module",
        ],
        answer: 1,
        explanation: "The same call works on different classes, each with its own behaviour.",
      },
      {
        question: "Why should UserPublic not inherit from UserCreate?",
        options: [
          "It is slower",
          "UserCreate contains the password, which would then appear in responses",
          "Pydantic forbids it",
          "It breaks /docs",
        ],
        answer: 1,
        explanation: "Inheriting copies all fields, including the password.",
      },
    ],
  },
];
