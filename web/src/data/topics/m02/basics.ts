import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: "python-variables-types",
    moduleId: "m02",
    groupId: "m02-basics",
    title: "Variables and Data Types",
    summary: "Store values in named variables and know the five basic types (str, int, float, bool, None) that every API request and response is made of.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 12,
    prerequisites: [],
    related: ["python-dicts-lists", "python-type-hints", "what-is-json"],
    keywords: ["variable", "str", "int", "float", "bool", "None", "type conversion", "casting", "f-string"],
    learningObjectives: [
      "Create variables and explain that a variable is a name pointing at a value",
      "Recognise str, int, float, bool and None and check a value's type with type()",
      "Convert text to numbers with int() / float() and understand why web input is always text",
    ],
    what: `A **variable** is a name that points at a value: \`age = 36\`. A **data type** says what kind of value it is and what you can do with it.

The basic types you will meet in every API:
- \`str\` - text: \`"Ada"\`
- \`int\` - whole numbers: \`36\`
- \`float\` - decimal numbers: \`1.68\`
- \`bool\` - \`True\` or \`False\`
- \`None\` - "no value" (the type is \`NoneType\`)`,
    why: "An API receives data and sends data. That data is always made of these few types. If you know which type a value has, you know what you can do with it - you can add two `int`s, but adding `\"36\" + \"1\"` joins text into `\"361\"`. Many beginner bugs are simply the wrong type.",
    how: `1. \`name = "Ada"\` creates the value \`"Ada"\` in memory and binds the name \`name\` to it.
2. Python is **dynamically typed**: the *value* has a type, the variable does not. You can later write \`name = 5\`.
3. \`type(value)\` tells you the type at runtime.
4. You convert between types with \`int()\`, \`float()\`, \`str()\`, \`bool()\`. A conversion that makes no sense (\`int("abc")\`) raises a \`ValueError\`.`,
    when: "All the time. Every value that flows through an endpoint - an id from the URL, a price in a JSON body, a flag like `is_active` - is one of these types.",
    where: "In FastAPI, the types you write next to parameters (`item_id: int`, `price: float`, `featured: bool`) decide how incoming text is converted. In JSON responses, `str/int/float/bool/None` become JSON strings, numbers, `true/false` and `null`.",
    whenNot: "Do not use a single variable to hold many related values (`user1_name`, `user1_age`...). Group them in a dict, a list, or (in FastAPI) a Pydantic model.",
    analogy: "A variable is a sticky label you put on a box. The type is what kind of thing is inside the box - a letter (text), a number of coins (int), a measured weight (float), a light switch (bool) or nothing at all (None).",
    explanation: [
      {
        heading: "Naming rules",
        body: "- Use `snake_case`: `user_name`, `total_price`.\n- Names can contain letters, digits and `_`, but cannot start with a digit.\n- Constants (values you never change) are written in `UPPER_CASE` by convention: `MAX_PAGE_SIZE = 100`.",
      },
      {
        heading: "Everything from the web arrives as text",
        body: "A URL like `/items?page=2` contains the **text** `\"2\"`, not the number 2. Plain Python would need `int(page)` before doing maths. FastAPI does this conversion for you - but only because you tell it the type.",
      },
      {
        heading: "None is not the same as 0 or \"\"",
        body: "`None` means \"there is no value\". `0` is a real number and `\"\"` is a real (empty) string. Check for `None` with `is None`, not `== None`.",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `Each parameter's type tells FastAPI how to convert the text from the URL:

\`\`\`python
from fastapi import FastAPI

app = FastAPI()


@app.get("/items/{item_id}")
def read_item(item_id: int, price: float = 0.0, featured: bool = False):
    # The URL is text, but FastAPI converts it using the declared types
    return {"item_id": item_id, "price": price, "featured": featured}
# GET /items/5?price=9.5&featured=true
# -> {"item_id": 5, "price": 9.5, "featured": true}
\`\`\`

\`"5"\` becomes \`5\`, \`"9.5"\` becomes \`9.5\` and \`"true"\` becomes \`True\` - automatically.`,
      },
    ],
    syntax: `name = "Ada"        # str
age = 36            # int
price = 9.99        # float
is_active = True    # bool
middle_name = None  # NoneType`,
    examples: [
      {
        id: "vars-types-basics",
        title: "Basic types and conversion",
        language: "python",
        filename: "types_demo.py",
        description: "Create one value of each basic type, inspect it, and see why text from a URL must be converted before maths.",
        code: `name = "Ada"            # str  - text
age = 36                # int  - whole number
height = 1.68           # float - decimal number
is_admin = False        # bool - True or False
nickname = None         # NoneType - "no value yet"

print(type(name), type(age), type(height), type(is_admin), type(nickname))

# Values that arrive from the web are TEXT. Convert them yourself:
age_from_url = "36"
print(age_from_url + "1")        # string joining, not maths!
print(int(age_from_url) + 1)     # convert first, then add

# f-strings build text from values
print(f"{name} is {age} years old, admin={is_admin}")

# int("abc") is impossible -> ValueError
try:
    int("abc")
except ValueError as e:
    print("Error:", e)`,
        output: `<class 'str'> <class 'int'> <class 'float'> <class 'bool'> <class 'NoneType'>
361
37
Ada is 36 years old, admin=False
Error: invalid literal for int() with base 10: 'abc'`,
        runnable: true,
        lineByLine: [
          {
            lines: "1-5",
            text: "Five variables, one per basic type. The comment shows the type Python infers from the value.",
          },
          {
            lines: "7",
            text: "`type()` returns the class of each value.",
          },
          {
            lines: "10-11",
            text: "`\"36\" + \"1\"` joins two strings: the result is `\"361\"`, not 37.",
          },
          {
            lines: "12",
            text: "`int()` converts the text to a number first, so the addition is real maths.",
          },
          {
            lines: "15",
            text: "An f-string inserts values into text using `{...}`.",
          },
          {
            lines: "18-21",
            text: "`int(\"abc\")` cannot work, so Python raises `ValueError`, which we catch and print.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Doing maths on values that are still strings (`\"10\" + \"5\"`).",
        why: "`+` on strings joins them, giving `\"105\"`.",
        fix: "Convert with `int()`/`float()` first - or, in FastAPI, declare the parameter type and let FastAPI convert.",
      },
      {
        mistake: "Comparing with `== None`.",
        why: "It usually works but can be fooled by objects that redefine `==`; style guides require `is None`.",
        fix: "Write `if value is None:`.",
      },
      {
        mistake: "Storing money as `float` and expecting exact results (`0.1 + 0.2`).",
        why: "Floats are binary approximations: `0.1 + 0.2 == 0.30000000000000004`.",
        fix: "For money use `decimal.Decimal` or store whole cents as `int`.",
      },
    ],
    bestPractices: [
      "Use descriptive snake_case names (`total_price`, not `tp`).",
      "Use `None` to mean \"missing\", and check it with `is None`.",
      "Convert input to the right type as early as possible (FastAPI does it for you via type hints).",
    ],
    realWorld: "A shop API receives `GET /products?max_price=50&in_stock=true`. Both values arrive as text. With `max_price: float` and `in_stock: bool` in the endpoint signature, FastAPI hands your function `50.0` and `True`, ready to compare against prices from the database.",
    quiz: [
      {
        question: "What does `print(\"7\" + \"3\")` output?",
        options: ["10", "73", "An error", "\"7 3\""],
        answer: 1,
        explanation: "Both values are strings, so `+` joins them into \"73\".",
      },
      {
        question: "Which value means \"no value at all\" in Python?",
        options: ["0", "\"\"", "None", "False"],
        answer: 2,
        explanation: "`None` is Python's explicit \"nothing\". 0, \"\" and False are real values.",
      },
      {
        question: "What type is the value of `page` in a URL like `/items?page=2` before any conversion?",
        options: ["int", "float", "str", "bool"],
        answer: 2,
        explanation: "Everything in a URL is text. FastAPI converts it only if you declare a type like `page: int`.",
      },
    ],
    challenge: {
      title: "Parse a price",
      description: "Given `raw = \"19.99\"` and `qty = \"3\"` (both text, as from a URL), print the total price rounded to 2 decimals.",
      starterCode: `raw = "19.99"
qty = "3"
# print the total`,
      hints: ["Convert `raw` with `float()` and `qty` with `int()`.", "`round(x, 2)` rounds to 2 decimals."],
      solution: `raw = "19.99"
qty = "3"
total = float(raw) * int(qty)
print(round(total, 2))  # 59.97`,
      solutionExplanation: "Converting first turns text into numbers, so `*` is real multiplication instead of string repetition.",
    },
  },
  {
    id: "python-dicts-lists",
    moduleId: "m02",
    groupId: "m02-basics",
    title: "Lists, Tuples, Dictionaries and Sets",
    summary: "Python's four built-in collections - and why lists of dicts are the shape of almost all JSON data an API sends and receives.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 18,
    prerequisites: ["python-variables-types"],
    related: ["python-loops", "python-comprehensions", "what-is-json"],
    keywords: ["list", "tuple", "dict", "dictionary", "set", "collection", "unpacking", ".get()"],
    learningObjectives: [
      "Choose between list, tuple, dict and set based on order, mutability and uniqueness",
      "Read and update dict values safely with [] and .get()",
      "Recognise a list of dicts as the Python form of a JSON array of objects",
    ],
    what: `A **collection** holds many values in one variable. Python has four built-in ones:

- \`list\` - \`[1, 2, 2]\`: ordered, changeable, duplicates allowed.
- \`tuple\` - \`(1, 2)\`: ordered, **cannot be changed** after creation.
- \`dict\` - \`{"id": 1, "name": "Ada"}\`: key -> value pairs; keys are unique; keeps insertion order.
- \`set\` - \`{1, 2}\`: unordered, **unique** values only.`,
    why: "Real data comes in groups: a list of products, a user with many fields, a set of unique tags. JSON - the language APIs speak - is made of exactly two structures: arrays (Python lists) and objects (Python dicts). If you can work with lists and dicts, you can work with any API data.",
    how: `- **list**: index from 0 (\`tags[0]\`), add with \`.append()\`, length with \`len()\`.
- **tuple**: like a list you cannot change. Great for fixed pairs; unpack with \`x, y = point\`.
- **dict**: look up by key (\`user["name"]\`), add/replace with \`user["email"] = ...\`, read safely with \`user.get("phone", default)\`.
- **set**: keeps only unique values; \`in\` checks are very fast.`,
    when: "Use a **list** for an ordered sequence of similar things, a **dict** for one record with named fields or a lookup table by id, a **tuple** for small fixed groups (coordinates, returning two values), and a **set** to remove duplicates or check membership quickly.",
    where: "Request bodies are parsed into dicts; responses are usually dicts or lists of dicts; in-memory \"fake databases\" in tutorials are dicts keyed by id; `tags: list[str]` and `set[str]` appear in Pydantic models.",
    whenNot: "Do not use a dict to model a complex record that travels through your API - use a Pydantic model (m06) so the fields are validated and documented. Do not use a list when you constantly look items up by id; a dict keyed by id is much faster.",
    analogy: "A list is a numbered queue of people; a tuple is a sealed envelope with a fixed number of items; a dict is a phone book (name -> number); a set is a guest list where each name can appear only once.",
    explanation: [
      {
        heading: "Dicts are JSON objects, lists are JSON arrays",
        body: `\`\`\`text
Python                                 JSON
{"id": 1, "tags": ["a"], "x": None}  ->  {"id": 1, "tags": ["a"], "x": null}
\`\`\`
When FastAPI returns a dict, the client receives a JSON object with the same keys.`,
      },
      {
        heading: "Safe lookups with .get()",
        body: "`user[\"phone\"]` raises `KeyError` when the key is missing. `user.get(\"phone\")` returns `None` (or a default you pass) instead. Use `[]` when the key *must* exist, `.get()` when it is optional.",
      },
      {
        heading: "Mutable vs immutable",
        body: "Lists, dicts and sets can be changed in place (*mutable*). Tuples, strings and numbers cannot (*immutable*). Only immutable values can be dict keys or set members - that is why `(\"GET\", \"/hello\")` (a tuple) can be a dict key but a list cannot.",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `A dict standing in for a database, returned as a list of dicts:

\`\`\`python
from fastapi import FastAPI

app = FastAPI()

fake_db = {1: {"id": 1, "name": "Ada"}, 2: {"id": 2, "name": "Linus"}}


@app.get("/users")
def list_users() -> list[dict]:
    return list(fake_db.values())   # a list of dicts -> a JSON array of objects
\`\`\`

\`GET /users\` returns the JSON array \`[{"id":1,"name":"Ada"},{"id":2,"name":"Linus"}]\`.`,
      },
    ],
    syntax: `items = ["a", "b"]          # list
point = (3, 4)              # tuple
user = {"id": 1, "name": "Ada"}  # dict
tags = {"api", "python"}    # set`,
    examples: [
      {
        id: "collections-tour",
        title: "A tour of the four collections",
        language: "python",
        filename: "collections_demo.py",
        description: "Create, read and modify each collection type, ending with the list-of-dicts shape you will see in every API.",
        code: `# list: ordered, changeable, allows duplicates
tags = ["python", "api", "python"]
tags.append("fastapi")
print("list :", tags, "| first:", tags[0], "| count:", len(tags))

# tuple: ordered, NOT changeable (immutable)
point = (10, 20)
x, y = point                      # unpacking
print("tuple:", point, "| x =", x, "y =", y)

# dict: key -> value pairs (this is what JSON objects become)
user = {"id": 1, "name": "Ada", "is_active": True}
user["email"] = "ada@example.com"  # add a key
print("dict :", user)
print("name :", user["name"], "| missing key with .get():", user.get("phone", "n/a"))

# set: unordered, unique values only
unique_tags = set(tags)
print("set  :", sorted(unique_tags), "| 'api' in set?", "api" in unique_tags)

# A list of dicts is the most common shape of API data
users = [{"id": 1, "name": "Ada"}, {"id": 2, "name": "Linus"}]
for u in users:
    print(u["id"], u["name"])`,
        output: `list : ['python', 'api', 'python', 'fastapi'] | first: python | count: 4
tuple: (10, 20) | x = 10 y = 20
dict : {'id': 1, 'name': 'Ada', 'is_active': True, 'email': 'ada@example.com'}
name : Ada | missing key with .get(): n/a
set  : ['api', 'fastapi', 'python'] | 'api' in set? True
1 Ada
2 Linus`,
        runnable: true,
        lineByLine: [
          {
            lines: "2-4",
            text: "A list keeps order and duplicates. `.append()` adds to the end, `[0]` reads the first item.",
          },
          {
            lines: "7-9",
            text: "A tuple is fixed. `x, y = point` *unpacks* it into two variables.",
          },
          {
            lines: "12-15",
            text: "A dict maps keys to values. Assigning a new key adds it; `.get()` returns a default for missing keys instead of crashing.",
          },
          {
            lines: "18-19",
            text: "`set()` drops the duplicate \"python\". `in` checks membership. (`sorted` just makes the printout stable.)",
          },
          {
            lines: "22-24",
            text: "A list of dicts - exactly what a JSON array of objects becomes in Python.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Reading a missing key with `d[\"key\"]`.",
        why: "Raises `KeyError` and, inside an endpoint, a 500 error.",
        fix: "Use `d.get(\"key\")` for optional keys, or check `if \"key\" in d` first.",
      },
      {
        mistake: "Writing `{}` and expecting an empty set.",
        why: "`{}` is an empty **dict**.",
        fix: "Use `set()` for an empty set.",
      },
      {
        mistake: "Searching a long list repeatedly by id (`for u in users: if u[\"id\"] == ...`).",
        why: "Each search scans the whole list.",
        fix: "Keep a dict keyed by id: `users_by_id[42]`.",
      },
    ],
    bestPractices: [
      "Store records you look up by id in a dict keyed by id.",
      "Use tuples for small fixed groups and for returning several values.",
      "Use `.get()` with a default for optional keys.",
      "In FastAPI, move from raw dicts to Pydantic models as soon as data shape matters.",
    ],
    realWorld: "A to-do API keeps `todos = {1: {\"id\": 1, \"title\": \"Buy milk\", \"tags\": [\"home\"]}}` while prototyping. `GET /todos` returns `list(todos.values())`, `GET /todos/{id}` returns `todos[id]`, and a set of all tags powers a tag filter dropdown in the frontend.",
    quiz: [
      {
        question: "Which collection automatically removes duplicates?",
        options: ["list", "tuple", "dict", "set"],
        answer: 3,
        explanation: "Sets keep only unique values.",
      },
      {
        question: "What does `{\"a\": 1}.get(\"b\", 0)` return?",
        options: ["None", "0", "KeyError", "1"],
        answer: 1,
        explanation: "`.get()` returns the default (0) when the key is missing.",
      },
      {
        question: "A JSON array of objects becomes which Python value?",
        options: ["A tuple of sets", "A dict of lists", "A list of dicts", "A set of dicts"],
        answer: 2,
        explanation: "JSON arrays map to lists and JSON objects map to dicts.",
      },
      {
        question: "Why can a tuple be a dict key but a list cannot?",
        options: ["Tuples are faster", "Tuples are immutable (hashable)", "Lists are ordered", "It is a style rule only"],
        answer: 1,
        explanation: "Dict keys must be hashable, which requires immutability. Lists can change, so they cannot be keys.",
      },
    ],
    challenge: {
      title: "Index users by id",
      description: "Turn `users = [{\"id\": 1, \"name\": \"Ada\"}, {\"id\": 2, \"name\": \"Linus\"}]` into a dict keyed by id, then print the name of user 2 and safely print user 3's name (or \"unknown\").",
      starterCode: "users = [{\"id\": 1, \"name\": \"Ada\"}, {\"id\": 2, \"name\": \"Linus\"}]",
      hints: ["Loop over the list and assign `by_id[u[\"id\"]] = u`.", "Use `.get(3)` and handle `None`."],
      solution: `users = [{"id": 1, "name": "Ada"}, {"id": 2, "name": "Linus"}]
by_id = {}
for u in users:
    by_id[u["id"]] = u
print(by_id[2]["name"])                # Linus
user3 = by_id.get(3)
print(user3["name"] if user3 else "unknown")  # unknown`,
      solutionExplanation: "A dict keyed by id gives instant lookups; `.get()` avoids a KeyError for missing ids.",
    },
  },
  {
    id: "python-conditionals",
    moduleId: "m02",
    groupId: "m02-basics",
    title: "Conditional Statements",
    summary: "Make decisions with if / elif / else, combine conditions with and / or / not, and understand truthiness - the logic behind every 404 and 403.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 10,
    prerequisites: ["python-variables-types"],
    related: ["python-exceptions", "http-status-codes"],
    keywords: ["if", "elif", "else", "and", "or", "not", "truthy", "falsy", "is None", "ternary"],
    learningObjectives: [
      "Write if / elif / else chains",
      "Combine conditions with and, or, not",
      "Predict which values are truthy or falsy",
    ],
    what: "A **conditional statement** runs a block of code only when a condition is `True`. `if` checks the first condition, `elif` (\"else if\") checks more, and `else` runs when nothing matched.",
    why: "Backend code is full of decisions: does this user exist? Is the password correct? Is the user an admin? Is the item in stock? Each answer leads to a different response (200, 404, 403...).",
    how: `1. Python evaluates the condition after \`if\`.
2. If it is truthy, the indented block runs and the rest of the chain is skipped.
3. Otherwise each \`elif\` is tried in order; the first truthy one wins.
4. If none match, the \`else\` block runs (if there is one).

Indentation (4 spaces) defines which lines belong to the block.`,
    when: "Whenever behaviour depends on data: validating input, checking permissions, choosing a status code, handling a missing record.",
    where: "Inside nearly every endpoint: `if user is None: raise HTTPException(404)`, `if not user.is_active: raise HTTPException(403)`, `if q: results = filter(...)`.",
    whenNot: "Long `if/elif` chains that map a value to a result are often clearer as a dict lookup (`STATUS_TEXT[code]`). For *validation* of input shapes, prefer Pydantic (m06) instead of hand-written ifs.",
    analogy: "A bouncer at a club: if you are on the list, come in; elif you have a ticket, come in; else, go home.",
    explanation: [
      {
        heading: "Truthiness",
        body: "In an `if`, any value can be used. Falsy values: `False`, `None`, `0`, `0.0`, `\"\"`, `[]`, `{}`, `set()`. Everything else is truthy. So `if q:` means \"if q is not None and not empty\".",
      },
      {
        heading: "Comparison and logic operators",
        body: `- Compare: \`==\`, \`!=\`, \`<\`, \`<=\`, \`>\`, \`>=\`
- Identity: \`is\`, \`is not\` (use for \`None\`)
- Membership: \`in\`, \`not in\`
- Combine: \`and\`, \`or\`, \`not\``,
      },
      {
        heading: "One-line conditional expression",
        body: "`label = \"adult\" if age >= 18 else \"minor\"` - handy for short choices.",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `Guard clauses that return the right error early:

\`\`\`python
from fastapi import FastAPI, HTTPException

app = FastAPI()
users = {1: {"name": "Ada", "is_active": False}}


@app.get("/users/{user_id}")
def get_user(user_id: int):
    user = users.get(user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    if not user["is_active"]:
        raise HTTPException(status_code=403, detail="User is disabled")
    return user
\`\`\`

\`GET /users/2\` -> 404, \`GET /users/1\` -> 403 because Ada is inactive.`,
      },
    ],
    syntax: `if condition:
    ...
elif other_condition:
    ...
else:
    ...`,
    examples: [
      {
        id: "conditionals-demo",
        title: "Status classes, truthiness and combined checks",
        language: "python",
        filename: "conditionals.py",
        description: "Classify HTTP status codes, test which values are truthy, and combine conditions like an authorisation check.",
        code: `def describe_status(code: int) -> str:
    if code < 300:
        return "success"
    elif code < 400:
        return "redirect"
    elif code < 500:
        return "client error"
    else:
        return "server error"

for code in (200, 301, 404, 500):
    print(code, "->", describe_status(code))

# Truthiness: empty things and None count as False
for value in ("", "hi", 0, 5, [], [1], None):
    print(repr(value), "is", "truthy" if value else "falsy")

# Combining conditions
user = {"name": "Ada", "is_active": True, "role": "admin"}
if user["is_active"] and user["role"] == "admin":
    print("Access granted")
if user.get("email") is None:
    print("No email on file")`,
        output: `200 -> success
301 -> redirect
404 -> client error
500 -> server error
'' is falsy
'hi' is truthy
0 is falsy
5 is truthy
[] is falsy
[1] is truthy
None is falsy
Access granted
No email on file`,
        runnable: true,
        lineByLine: [
          {
            lines: "1-9",
            text: "An if/elif/else chain. The first true condition wins, so order matters: 404 is not < 300 or < 400, but is < 500.",
          },
          {
            lines: "11-12",
            text: "Call the function for four codes.",
          },
          {
            lines: "15-16",
            text: "Empty strings, 0, empty lists and None are falsy; non-empty values are truthy.",
          },
          {
            lines: "20-21",
            text: "`and` requires both conditions to be true.",
          },
          {
            lines: "22-23",
            text: "`.get()` returns None for the missing key; `is None` checks for it.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Using `=` instead of `==` in a condition.",
        why: "`=` assigns; Python raises a SyntaxError in an `if`.",
        fix: "Use `==` to compare.",
      },
      {
        mistake: "Writing `if q:` when 0 is a valid value.",
        why: "0 is falsy, so a real value is treated as missing.",
        fix: "Be explicit: `if q is not None:`.",
      },
      {
        mistake: "Deeply nested ifs.",
        why: "Hard to read and easy to get wrong.",
        fix: "Use guard clauses: handle the error case first and return/raise early.",
      },
    ],
    bestPractices: [
      "Prefer guard clauses (check-and-exit early) to deep nesting.",
      "Use `is None` / `is not None` for None checks.",
      "Order elif branches from most specific to most general.",
    ],
    realWorld: "A login endpoint: if the username does not exist -> 401; elif the password is wrong -> 401; elif the account is locked -> 403; else issue a token. Each branch maps a business rule to an HTTP status code.",
    quiz: [
      {
        question: "Which value is truthy?",
        options: ["0", "\"\"", "[0]", "None"],
        answer: 2,
        explanation: "`[0]` is a non-empty list, so it is truthy even though it contains 0.",
      },
      {
        question: "For `code = 404`, which branch runs: `if code < 300`, `elif code < 400`, `elif code < 500`, `else`?",
        options: ["first", "second", "third", "else"],
        answer: 2,
        explanation: "404 is not < 300 or < 400 but is < 500.",
      },
      {
        question: "What is the recommended way to check for None?",
        options: ["x == None", "x is None", "not x", "x.isNone()"],
        answer: 1,
        explanation: "`is None` checks identity with the single None object and is the idiomatic form.",
      },
    ],
  },
  {
    id: "python-loops",
    moduleId: "m02",
    groupId: "m02-basics",
    title: "Loops",
    summary: "Repeat work with for and while loops, iterate over lists and dicts, and control the flow with break and continue.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 12,
    prerequisites: ["python-dicts-lists"],
    related: ["python-comprehensions", "python-conditionals"],
    keywords: ["for", "while", "range", "enumerate", "items()", "break", "continue", "iterate"],
    learningObjectives: [
      "Loop over lists, dicts (.items()) and ranges",
      "Use enumerate to get an index",
      "Use break, continue and while loops correctly",
    ],
    what: "A **loop** repeats a block of code. A `for` loop runs once for each item in a collection (it *iterates* over it). A `while` loop runs as long as a condition stays true.",
    why: "APIs constantly process many things: sum the totals of all orders, check each item in a cart, convert every database row into a response object.",
    how: `- \`for item in items:\` - Python takes the items one by one and runs the block for each.
- \`for key, value in d.items():\` - iterate over a dict's pairs.
- \`for i, item in enumerate(items):\` - also get the position.
- \`range(5)\` produces 0, 1, 2, 3, 4.
- \`continue\` skips to the next item; \`break\` stops the loop.
- \`while condition:\` repeats until the condition becomes false - make sure something changes, or it never ends.`,
    when: "Use `for` for \"do this for each item\". Use `while` for \"keep trying until...\" (retries, polling) where you do not know the count in advance.",
    where: "Aggregating totals in an endpoint, converting ORM objects to dicts, validating each line of an uploaded CSV, retrying a call to an external API.",
    whenNot: "If you are just building a new list from an old one, a list comprehension is shorter. Never use `while True` without a clear `break`. Do not loop over database rows in Python to filter them - filter in the SQL query instead (m09).",
    analogy: "A teacher marking a stack of exams: take the top paper, mark it, put it aside, repeat until the stack is empty (for loop). Waiting for a kettle: keep checking until it boils (while loop).",
    explanation: [
      {
        heading: "Looping over dicts",
        body: "`for k in d:` gives keys; `for v in d.values():` gives values; `for k, v in d.items():` gives both. Use `.items()` most of the time.",
      },
      {
        heading: "Do not modify a list while looping over it",
        body: "Removing items from the list you are iterating skips elements. Build a new list instead (a comprehension is perfect for that).",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `Summing data before returning it:

\`\`\`python
from fastapi import FastAPI

app = FastAPI()
orders = [{"id": 1, "total": 20.0}, {"id": 2, "total": 35.5}]


@app.get("/orders/summary")
def summary():
    grand_total = 0.0
    for order in orders:
        grand_total += order["total"]
    return {"count": len(orders), "grand_total": grand_total}
\`\`\`

\`GET /orders/summary\` -> \`{"count": 2, "grand_total": 55.5}\`.`,
      },
    ],
    syntax: `for item in items:
    ...

for key, value in d.items():
    ...

while condition:
    ...`,
    examples: [
      {
        id: "loops-demo",
        title: "for, enumerate, dict loops, break/continue and while",
        language: "python",
        filename: "loops.py",
        description: "Process a product list the way an endpoint would, and see each loop tool in action.",
        code: `products = [
    {"name": "Keyboard", "price": 49.0, "in_stock": True},
    {"name": "Mouse", "price": 19.5, "in_stock": False},
    {"name": "Monitor", "price": 189.0, "in_stock": True},
]

# for loop over a list
for p in products:
    print(p["name"], p["price"])

# enumerate gives you the index too
for i, p in enumerate(products, start=1):
    print(i, p["name"])

# loop over a dict's keys and values
stock = {"keyboard": 3, "mouse": 0}
for item, qty in stock.items():
    print(f"{item}: {qty}")

# break / continue
for p in products:
    if not p["in_stock"]:
        continue            # skip this one
    if p["price"] > 100:
        print("First expensive item in stock:", p["name"])
        break               # stop the loop

# while loop: repeat until a condition changes
attempts = 0
while attempts < 3:
    attempts += 1
    print("retry attempt", attempts)`,
        output: `Keyboard 49.0
Mouse 19.5
Monitor 189.0
1 Keyboard
2 Mouse
3 Monitor
keyboard: 3
mouse: 0
First expensive item in stock: Monitor
retry attempt 1
retry attempt 2
retry attempt 3`,
        runnable: true,
        lineByLine: [
          {
            lines: "1-5",
            text: "A list of dicts - typical API data.",
          },
          {
            lines: "8-9",
            text: "A for loop: `p` is each product dict in turn.",
          },
          {
            lines: "12-13",
            text: "`enumerate(..., start=1)` yields (position, item) pairs.",
          },
          {
            lines: "16-18",
            text: "`.items()` yields (key, value) pairs from a dict.",
          },
          {
            lines: "21-26",
            text: "`continue` skips the out-of-stock mouse; `break` stops at the first in-stock item over 100.",
          },
          {
            lines: "29-32",
            text: "A while loop with a counter that changes each time, so it ends after 3 attempts.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Forgetting to update the condition variable in a while loop.",
        why: "The loop never ends and your server hangs.",
        fix: "Make sure each iteration moves towards the exit condition, or use `for attempt in range(3):`.",
      },
      {
        mistake: "Using `range(len(items))` and `items[i]` everywhere.",
        why: "Verbose and error-prone.",
        fix: "Loop over items directly; use `enumerate` if you need the index.",
      },
      {
        mistake: "Removing items from a list during iteration.",
        why: "The loop skips elements.",
        fix: "Create a new filtered list instead.",
      },
    ],
    bestPractices: [
      "Iterate directly over collections; use enumerate for indexes.",
      "Prefer `for attempt in range(n)` over `while` for bounded retries.",
      "Use comprehensions for simple transformations.",
    ],
    realWorld: "A CSV-import endpoint loops over each uploaded row, validates it, collects errors with their row numbers (via enumerate), and returns a summary like `{\"imported\": 98, \"errors\": [{\"row\": 14, \"msg\": \"bad email\"}]}`.",
    quiz: [
      {
        question: "What does `continue` do inside a loop?",
        options: [
          "Stops the loop",
          "Skips to the next iteration",
          "Restarts the loop from the beginning",
          "Pauses for one second",
        ],
        answer: 1,
        explanation: "`continue` skips the rest of the current iteration.",
      },
      {
        question: "Which gives both keys and values of dict `d`?",
        options: ["for k in d", "for k, v in d", "for k, v in d.items()", "for v in d.values()"],
        answer: 2,
        explanation: "`.items()` yields (key, value) pairs.",
      },
      {
        question: "What does `list(range(3))` produce?",
        options: ["[1, 2, 3]", "[0, 1, 2]", "[0, 1, 2, 3]", "[3]"],
        answer: 1,
        explanation: "range stops *before* the end value.",
      },
    ],
  },
  {
    id: "python-comprehensions",
    moduleId: "m02",
    groupId: "m02-basics",
    title: "List (and Dict) Comprehensions",
    summary: "Build new lists, dicts and sets in one readable line - the idiomatic way to filter and transform API data.",
    kind: "pattern",
    difficulty: "beginner",
    estimatedMinutes: 12,
    prerequisites: ["python-loops"],
    related: ["python-lambda", "python-dicts-lists"],
    keywords: ["list comprehension", "dict comprehension", "set comprehension", "filter", "map"],
    learningObjectives: [
      "Rewrite a for-append loop as a list comprehension",
      "Add an if filter to a comprehension",
      "Build dicts and sets with comprehensions",
    ],
    what: "A **comprehension** is a compact expression that builds a new collection from an existing one: `[expression for item in items if condition]`.",
    why: "Filtering and transforming data is a huge part of backend work (\"only active users\", \"just the names\", \"prices with tax\"). Comprehensions do it in one line that reads almost like English, and they are faster than an equivalent append loop.",
    how: `Read \`[p["name"] for p in products if p["in_stock"]]\` right to left in three parts:
1. \`for p in products\` - loop over each product,
2. \`if p["in_stock"]\` - keep only those where this is true,
3. \`p["name"]\` - put this value into the new list.

Swap brackets for other collections: \`{k: v for ...}\` makes a dict, \`{x for ...}\` a set.`,
    when: "When creating a new collection from another with a simple transform and/or filter.",
    where: "Filtering results by a query parameter, converting ORM objects to response dicts (`[to_dict(u) for u in users]`), building lookup tables (`{u.id: u for u in users}`).",
    whenNot: "When the logic needs several statements, error handling or side effects (printing, saving to a DB). Then a normal for loop is clearer. Avoid nesting more than two `for`s in one comprehension.",
    analogy: "A sieve and a stamp in one: pour items in, the sieve keeps only some (filter), the stamp changes each one (transform), and a new box collects the result.",
    explanation: [
      {
        heading: "Loop vs comprehension",
        body: `\`\`\`python
names = []
for p in products:
    names.append(p["name"])

# same result
names = [p["name"] for p in products]
\`\`\``,
      },
      {
        heading: "if at the end vs if-else in front",
        body: "`[x for x in xs if x > 0]` **filters**. `[x if x > 0 else 0 for x in xs]` **transforms** every item (keeps all of them). Different position, different meaning.",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `Filtering by an optional query parameter:

\`\`\`python
from fastapi import FastAPI

app = FastAPI()
products = [{"name": "Keyboard", "price": 49.0}, {"name": "Monitor", "price": 189.0}]


@app.get("/products")
def list_products(max_price: float | None = None):
    if max_price is None:
        return products
    return [p for p in products if p["price"] <= max_price]
\`\`\`

\`GET /products?max_price=100\` -> \`[{"name":"Keyboard","price":49.0}]\`.`,
      },
    ],
    syntax: `[expr for item in items if condition]
{key: value for item in items}
{expr for item in items}`,
    examples: [
      {
        id: "comprehension-demo",
        title: "Filter and transform products",
        language: "python",
        filename: "comprehensions.py",
        description: "The same data processed with a classic loop and then with list, dict and set comprehensions.",
        code: `products = [
    {"name": "Keyboard", "price": 49.0, "in_stock": True},
    {"name": "Mouse", "price": 19.5, "in_stock": False},
    {"name": "Monitor", "price": 189.0, "in_stock": True},
]

# Classic loop
names = []
for p in products:
    names.append(p["name"])
print(names)

# Same thing as a list comprehension
names = [p["name"] for p in products]
print(names)

# With a filter
in_stock = [p["name"] for p in products if p["in_stock"]]
print(in_stock)

# Transform values
prices_with_tax = [round(p["price"] * 1.2, 2) for p in products]
print(prices_with_tax)

# Dict comprehension: build a lookup table by name
by_name = {p["name"]: p["price"] for p in products}
print(by_name)

# Set comprehension: unique values
print({len(p["name"]) for p in products})`,
        output: `['Keyboard', 'Mouse', 'Monitor']
['Keyboard', 'Mouse', 'Monitor']
['Keyboard', 'Monitor']
[58.8, 23.4, 226.8]
{'Keyboard': 49.0, 'Mouse': 19.5, 'Monitor': 189.0}
{8, 5, 7}`,
        runnable: true,
        lineByLine: [
          {
            lines: "8-11",
            text: "The classic way: empty list, loop, append.",
          },
          {
            lines: "14",
            text: "The same result in one line.",
          },
          {
            lines: "18",
            text: "A trailing `if` keeps only in-stock products.",
          },
          {
            lines: "22",
            text: "Transform every price (add 20% tax, round to 2 decimals).",
          },
          {
            lines: "26",
            text: "A dict comprehension builds a name -> price lookup table.",
          },
          {
            lines: "30",
            text: "A set comprehension keeps only unique name lengths (8, 5, 7). Sets have no guaranteed order.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Using a comprehension only for side effects: `[print(x) for x in xs]`.",
        why: "It builds a useless list of None values and confuses readers.",
        fix: "Use a normal for loop for side effects.",
      },
      {
        mistake: "Putting `if/else` at the end: `[x for x in xs if x > 0 else 0]`.",
        why: "SyntaxError - a trailing if can only filter.",
        fix: "Move it to the front: `[x if x > 0 else 0 for x in xs]`.",
      },
      {
        mistake: "Cramming complex logic into one line.",
        why: "Unreadable and hard to debug.",
        fix: "Extract a helper function or use a loop.",
      },
    ],
    bestPractices: [
      "Use comprehensions for simple filter/transform; loops for anything more complex.",
      "Name the loop variable meaningfully (`p` for product, `u` for user).",
      "Use a dict comprehension to build id -> object lookups.",
    ],
    realWorld: "A search endpoint receives `?tag=python` and returns `[post for post in posts if \"python\" in post[\"tags\"]]`; the frontend renders the filtered list. Later the filtering moves into SQL, but the comprehension is perfect for the prototype.",
    quiz: [
      {
        question: "What does `[n * 2 for n in [1, 2, 3] if n != 2]` produce?",
        options: ["[2, 4, 6]", "[2, 6]", "[1, 3]", "[4]"],
        answer: 1,
        explanation: "2 is filtered out, the others are doubled: [2, 6].",
      },
      {
        question: "Which brackets create a dict comprehension?",
        options: ["[k: v for ...]", "(k: v for ...)", "{k: v for ...}", "<k: v for ...>"],
        answer: 2,
        explanation: "Curly braces with a `key: value` pair make a dict.",
      },
      {
        question: "When is a normal for loop better than a comprehension?",
        options: [
          "Never",
          "When building a list",
          "When each step has side effects or several statements",
          "When the list is short",
        ],
        answer: 2,
        explanation: "Comprehensions are for building collections; side effects and multi-step logic belong in loops.",
      },
    ],
    challenge: {
      title: "Active usernames",
      description: "From `users = [{\"name\": \"ada\", \"active\": True}, {\"name\": \"bob\", \"active\": False}, {\"name\": \"cy\", \"active\": True}]` build a list of active names in upper case.",
      starterCode: "users = [{\"name\": \"ada\", \"active\": True}, {\"name\": \"bob\", \"active\": False}, {\"name\": \"cy\", \"active\": True}]",
      hints: ["Filter with `if u[\"active\"]`.", "Transform with `.upper()`."],
      solution: `users = [{"name": "ada", "active": True}, {"name": "bob", "active": False}, {"name": "cy", "active": True}]
print([u["name"].upper() for u in users if u["active"]])  # ['ADA', 'CY']`,
    },
  },
];
