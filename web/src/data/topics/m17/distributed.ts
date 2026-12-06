import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'distributed-systems-fundamentals',
    moduleId: 'm17',
    groupId: 'm17-distributed',
    title: 'Distributed Systems Fundamentals',
    summary: 'Networks fail, clocks drift and you cannot have everything: partial failure, CAP and eventual consistency explained simply.',
    kind: 'concept',
    difficulty: 'industry',
    estimatedMinutes: 25,
    prerequisites: ['microservices', 'client-server-architecture'],
    related: ['resilience-retries', 'idempotency-keys', 'message-queues', 'database-scaling'],
    keywords: ['distributed systems', 'CAP theorem', 'eventual consistency', 'partition', 'fallacies of distributed computing', 'timeout', 'partial failure', 'saga', 'outbox'],
    learningObjectives: [
      'Explain partial failure and why a timeout does not tell you what happened',
      'Give an intuitive explanation of the CAP theorem',
      'Explain eventual consistency with a real example',
      'Name the patterns that deal with these problems',
    ],
    what:
      'A **distributed system** is any system whose parts run on different machines and communicate over a network: your API + database + Redis already is one, and microservices even more so.\n\nThree core ideas:\n- **Partial failure**: one part can fail while others keep running, and a caller often cannot tell *what* failed.\n- **CAP theorem** (intuition): when the network between nodes breaks (a **P**artition), a system must choose between **C**onsistency (every read sees the latest write, or gets an error) and **A**vailability (every request gets an answer, possibly stale).\n- **Eventual consistency**: copies of data may disagree for a short time but converge if no new updates arrive.',
    why:
      'Code that works perfectly on one machine breaks in subtle ways across a network: duplicate charges after retries, orders that "disappear" for a second on a replica, cascading outages from one slow service. Knowing the fundamentals helps you design for failure instead of being surprised by it.',
    how:
      '**The fallacies of distributed computing** (things engineers wrongly assume): the network is reliable, latency is zero, bandwidth is infinite, the network is secure, topology does not change, there is one administrator, transport cost is zero, the network is homogeneous.\n\n**What a timeout really means**: when a call times out, three things are possible: (1) the request never arrived, (2) it arrived and was processed but the response was lost, (3) it is still being processed. The simulation below shows cases 1 and 2. Because you cannot distinguish them, **retries must be safe**: that is why idempotency exists.\n\n**Patterns**: timeouts + retries with backoff, circuit breakers, idempotency keys, message queues with at-least-once delivery, the **outbox pattern** (write the event to your DB in the same transaction as the data, publish it afterwards), and **sagas** (a sequence of local transactions with compensating actions instead of one distributed transaction).',
    when:
      'Whenever your API calls anything over the network: databases, caches, other services, third-party APIs, queues.',
    whenNot:
      'Do not reach for distributed solutions (multi-region, consensus, sagas) when one database transaction in one service solves the problem. Avoiding distribution is often the best design decision.',
    where:
      'Payments (exactly-once charging), e-commerce (stock across warehouses), social feeds (eventually consistent timelines), DNS (eventually consistent by design).',
    analogy:
      'Sending a letter and waiting for a reply. If no reply comes, maybe your letter was lost, maybe theirs was, maybe they are still writing. Sending the same letter again might make them do the task twice, unless the letter says "this is request #42; ignore duplicates".',
    explanation: [
      {
        heading: 'CAP with an example',
        body: 'Two database nodes in different data centres; the link between them breaks. A user writes to node A, another reads from node B.\n- **Choose consistency (CP)**: node B refuses to answer (error) until it can confirm the latest value. Correct but unavailable.\n- **Choose availability (AP)**: node B answers with its possibly stale value. Always answers but may be wrong for a while.\nWithout a partition you can have both; CAP is about what happens *during* failures. Banks lean to C for balances; social media likes lean to A.',
      },
      {
        heading: 'Eventual consistency in everyday systems',
        body: 'You post a comment; a friend refreshes and does not see it for a second because their read hit a replica that has not caught up. A few hundred milliseconds later it appears. Designs that accept this are simpler to scale, but UI and business logic must tolerate it (e.g. read your own writes from the primary).',
      },
      {
        heading: 'Delivery guarantees',
        body: '- **At-most-once**: may lose messages, never duplicates.\n- **At-least-once**: never loses (with acks/retries), may duplicate, so consumers must be idempotent. Most queues work this way.\n- **Exactly-once**: very hard end-to-end; in practice achieved as at-least-once delivery plus idempotent processing.',
      },
    ],
    examples: [
      {
        id: 'unreliable-network-sim',
        title: 'Why a timeout does not tell you what happened',
        language: 'python',
        filename: 'network_sim.py',
        runnable: true,
        code: `import random

random.seed(7)  # fixed seed so the output is repeatable

bank_balance = {"ada": 100}


class Timeout(Exception):
    pass


def unreliable_withdraw(user: str, amount: int) -> int:
    """Simulates calling another service over a network."""
    roll = random.random()
    if roll < 0.2:
        raise Timeout("request lost on the way - server never saw it")
    bank_balance[user] -= amount  # the server DID the work...
    if roll < 0.4:
        raise Timeout("response lost on the way back - work was done!")
    return bank_balance[user]


for attempt in range(1, 7):
    try:
        new_balance = unreliable_withdraw("ada", 10)
        print(f"call {attempt}: ok, balance={new_balance}")
    except Timeout as e:
        print(f"call {attempt}: TIMEOUT ({e}); real balance={bank_balance['ada']}")`,
        lineByLine: [
          { lines: '3', text: 'Fixed seed so everyone sees the same "random" network behaviour.' },
          { lines: '12-20', text: '20 % of calls lose the request (no work done); another 20 % lose the response after the work was done; the rest succeed.' },
          { lines: '23-28', text: 'Six calls. The client sees only "TIMEOUT" or "ok"; we also print the real balance to reveal the truth.' },
        ],
        output: `call 1: TIMEOUT (response lost on the way back - work was done!); real balance=90
call 2: TIMEOUT (request lost on the way - server never saw it); real balance=90
call 3: ok, balance=80
call 4: TIMEOUT (request lost on the way - server never saw it); real balance=80
call 5: ok, balance=70
call 6: TIMEOUT (response lost on the way back - work was done!); real balance=60`,
        outputNote: 'Real output (Python 3.13). Calls 1 and 2 look identical to the client, yet one withdrew money and one did not. Blindly retrying call 1 would withdraw twice; see *Idempotency*.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Treating a timeout as "the operation failed".',
        why: 'It may have succeeded; retrying non-idempotent operations duplicates them.',
        fix: 'Make operations idempotent (idempotency keys) or check status before retrying.',
      },
      {
        mistake: 'Writing to the database and publishing an event as two separate steps.',
        why: 'A crash between them loses the event (or publishes an event for data that was rolled back).',
        fix: 'Use the transactional outbox pattern.',
      },
      {
        mistake: 'Assuming replicas are instantly up to date.',
        why: 'Replication lag causes "missing" data right after writes.',
        fix: 'Read your own writes from the primary, or tolerate lag in the UI.',
      },
    ],
    bestPractices: [
      'Every network call: timeout, bounded retries with backoff, idempotency.',
      'Prefer one database transaction over distributed coordination when possible.',
      'Design consumers to handle duplicates and out-of-order messages.',
    ],
    realWorld:
      'Payment APIs such as Stripe accept an `Idempotency-Key` header precisely because mobile networks drop responses: the app can safely retry a charge after a timeout without double-charging.',
    quiz: [
      {
        question: 'A call to a payment service times out. What do you know?',
        options: ['The payment failed', 'The payment succeeded', 'Nothing certain: it may or may not have been processed', 'The service is deleted'],
        answer: 2,
        explanation: 'Request or response may have been lost.',
      },
      {
        question: 'During a network partition, CAP says a system must choose between…',
        options: ['Speed and cost', 'Consistency and availability', 'SQL and NoSQL', 'Logs and metrics'],
        answer: 1,
        explanation: 'Partition tolerance is a given; choose C or A during the partition.',
      },
      {
        question: 'Most message queues provide which guarantee by default?',
        options: ['Exactly-once', 'At-least-once (duplicates possible)', 'Never deliver', 'At-most-once only'],
        answer: 1,
        explanation: 'Hence idempotent consumers.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'message-queues',
    moduleId: 'm17',
    groupId: 'm17-distributed',
    title: 'Message Queues: RabbitMQ, Kafka, Redis Streams',
    summary: 'Decouple producers from consumers: publish a message now, process it reliably later, with as many workers as needed.',
    kind: 'tool',
    difficulty: 'industry',
    estimatedMinutes: 25,
    prerequisites: ['distributed-systems-fundamentals', 'background-tasks'],
    related: ['celery-task-queues', 'redis-patterns', 'microservices', 'idempotency-keys'],
    keywords: ['message queue', 'broker', 'RabbitMQ', 'Kafka', 'Redis Streams', 'SQS', 'pub/sub', 'consumer group', 'ack', 'dead letter queue', 'event-driven'],
    learningObjectives: [
      'Explain producers, brokers, consumers, acknowledgements and dead-letter queues',
      'Compare RabbitMQ, Kafka, Redis Streams and cloud queues',
      'Use Redis Streams with a consumer group',
      'Know when a queue is worth the complexity',
    ],
    what:
      'A **message queue** (more generally a **message broker**) is a server that stores messages from **producers** until **consumers** process them. The producer does not wait for the work to finish and does not need to know who consumes.\n\n- **Queue / work distribution**: each message is processed by **one** of many workers (send this email, resize this image).\n- **Pub/sub / event streaming**: each message (event) is delivered to **every** interested subscriber group (OrderPlaced → email service, analytics, inventory).\n\nKey terms: **ack** (consumer confirms it finished, so the broker can forget the message), **redelivery** (unacked messages are retried), **dead-letter queue** (messages that keep failing are moved aside for inspection).',
    why:
      '- **Faster responses**: the API publishes and returns; slow work happens elsewhere.\n- **Smoothing spikes**: a queue absorbs bursts; workers process at a steady rate.\n- **Reliability**: if a worker crashes, unacked messages are redelivered.\n- **Decoupling**: new consumers subscribe to events without changing the producer.\n- **Independent scaling**: add workers when the queue grows.',
    how:
      '1. The FastAPI endpoint validates the request, saves what it must, and publishes a message (`{"type": "order_placed", "order_id": 101}`).\n2. The broker stores it durably.\n3. Workers in a **consumer group** pull messages; each message goes to one worker in the group.\n4. After processing, the worker **acks**. If it crashes first, the message stays pending and is redelivered or claimed by another worker.\n5. After N failed attempts the message goes to a dead-letter queue and an alert fires.',
    when:
      'Work that is slow, retryable or can happen later (emails, reports, ML batch inference, video processing, webhooks to third parties); event-driven integration between services; buffering load spikes.',
    whenNot:
      'If the client needs the result immediately in the same response, a queue adds latency and complexity. For tiny after-response jobs inside one app, FastAPI `BackgroundTasks` may be enough (m14), but those are lost if the process dies.',
    where:
      '- **RabbitMQ**: classic broker, flexible routing (exchanges, topics), great for task queues; used under Celery often.\n- **Apache Kafka**: distributed, partitioned, replayable event *log* with high throughput and retention; for event streaming and data pipelines (heavier to operate; managed options exist).\n- **Redis Streams / lists**: simple and fast if you already run Redis; consumer groups and acks with Streams.\n- **Cloud**: AWS SQS/SNS, Google Pub/Sub, Azure Service Bus: fully managed.\n- Python task frameworks on top: Celery, Dramatiq, ARQ, RQ, Taskiq (m14 *Task queues*).',
    analogy:
      'A restaurant order rail. Waiters (producers) clip order tickets on the rail and go back to customers; cooks (consumers) take the next ticket when ready. If a cook drops a dish, the ticket is still there to redo.',
    explanation: [
      {
        heading: 'Choosing quickly',
        body: '- Already have Redis, modest volume, background jobs → **Redis Streams** or a Redis-backed task library.\n- Task queues with routing, priorities, mature tooling → **RabbitMQ**.\n- High-volume event streams, multiple consumers replaying history, analytics pipelines → **Kafka** (or managed Kafka / Pub/Sub).\n- On a cloud and want zero ops → **SQS / Pub/Sub / Service Bus**.',
      },
      {
        heading: 'Idempotent consumers',
        body: 'With at-least-once delivery, the same message can arrive twice (e.g. the worker processed it but crashed before acking). Consumers must handle duplicates: store processed message IDs, or make the operation naturally idempotent ("set status = shipped" instead of "increment shipments").',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'Publish now, process later',
      actors: [
        { id: 'api', label: 'FastAPI', icon: 'Server', color: 'emerald' },
        { id: 'broker', label: 'Broker (stream)', icon: 'Inbox', color: 'rose' },
        { id: 'w1', label: 'worker-1', icon: 'Cpu', color: 'sky' },
        { id: 'w2', label: 'worker-2', icon: 'Cpu', color: 'amber' },
      ],
      steps: [
        { from: 'api', to: 'broker', label: 'XADD order_placed 101..103', detail: 'The endpoint publishes and immediately returns 202/201 to the client.' },
        { from: 'w1', to: 'broker', label: 'XREADGROUP count=2', detail: 'worker-1 takes two messages for the consumer group.' },
        { from: 'w1', to: 'broker', label: 'XACK 101, 102', detail: 'Done; the broker removes them from the pending list.' },
        { from: 'w2', to: 'broker', label: 'XREADGROUP → 103', detail: 'worker-2 takes the next message…' },
        { from: 'w2', to: 'w2', label: 'crash before ack', detail: 'Message 103 remains pending; it can be claimed (XAUTOCLAIM) and retried.', error: true },
      ],
    },
    examples: [
      {
        id: 'redis-streams-consumer-group',
        title: 'Redis Streams: producer, consumer group, ack, pending',
        language: 'python',
        filename: 'streams.py',
        code: `import fakeredis  # in-memory Redis for the demo; use redis.Redis(...) in real life

r = fakeredis.FakeRedis(decode_responses=True)
STREAM, GROUP = "orders:events", "email-workers"

# ---- Producer (your FastAPI endpoint): publish and return immediately ----
for order_id in (101, 102, 103):
    msg_id = r.xadd(STREAM, {"type": "order_placed", "order_id": order_id})
    print("published", msg_id)

# ---- Consumer group: several workers share the work, each message goes to one ----
r.xgroup_create(STREAM, GROUP, id="0")

batch = r.xreadgroup(GROUP, "worker-1", {STREAM: ">"}, count=2)
for _stream, messages in batch:
    for msg_id, fields in messages:
        print("worker-1 got", fields)
        r.xack(STREAM, GROUP, msg_id)  # "done" - remove from pending list

batch = r.xreadgroup(GROUP, "worker-2", {STREAM: ">"}, count=2)
for _stream, messages in batch:
    for msg_id, fields in messages:
        print("worker-2 got", fields, "-> crashes before ack!")

pending = r.xpending(STREAM, GROUP)
print("pending (delivered but not acked):", pending["pending"])`,
        lineByLine: [
          { lines: '1-3', text: '`fakeredis` emulates Redis in memory so the demo runs anywhere. In production: `redis.Redis.from_url(settings.redis_url)` with the same calls.' },
          { lines: '7-9', text: '`XADD` appends a message to the stream; Redis returns an ID (timestamp-sequence).' },
          { lines: '12', text: 'Create a consumer group that starts from the beginning of the stream.' },
          { lines: '14-18', text: 'worker-1 reads up to 2 *new* messages (`">"`) and acknowledges each after processing.' },
          { lines: '20-23', text: 'worker-2 reads the remaining message but "crashes" without acking.' },
          { lines: '25-26', text: 'The message is still pending, so it can be retried; nothing was lost.' },
        ],
        run: 'python streams.py',
        output: `published 1796500876104-0
published 1796500876104-1
published 1796500876104-2
worker-1 got {'type': 'order_placed', 'order_id': '101'}
worker-1 got {'type': 'order_placed', 'order_id': '102'}
worker-2 got {'type': 'order_placed', 'order_id': '103'} -> crashes before ack!
pending (delivered but not acked): 1`,
        outputNote: 'Real output (fakeredis 2.41, redis-py 8.2). Message IDs contain the current timestamp and differ per run. Note values come back as strings ("101").',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Acking a message before processing it.',
        why: 'A crash mid-processing loses the work silently.',
        fix: 'Ack after the work (and its DB writes) succeed.',
      },
      {
        mistake: 'Non-idempotent consumers.',
        why: 'Redeliveries send two emails or charge twice.',
        fix: 'Deduplicate by message/business ID.',
      },
      {
        mistake: 'No dead-letter handling.',
        why: 'A "poison" message fails forever, blocking or wasting workers.',
        fix: 'Limit retries; move to a DLQ and alert.',
      },
    ],
    bestPractices: [
      'Put an event ID, type, version and timestamp in every message.',
      'Monitor queue length and age of the oldest message.',
      'Use the outbox pattern when a DB write and a publish must both happen.',
    ],
    realWorld:
      'A photo app’s upload endpoint stores the original in S3 and publishes `photo_uploaded`. A pool of workers generates thumbnails, another consumer group runs a moderation ML model, and analytics consumes the same event, all without the upload endpoint knowing about them.',
    quiz: [
      {
        question: 'What does an acknowledgement (ack) tell the broker?',
        options: ['The message was published', 'The consumer finished processing; it can be removed', 'The worker is starting', 'The queue is full'],
        answer: 1,
        explanation: 'Unacked messages are redelivered.',
      },
      {
        question: 'Which tool is a replayable, partitioned event log for high-volume streams?',
        options: ['Kafka', 'SQLite', 'Nginx', 'pytest'],
        answer: 0,
        explanation: 'Kafka keeps events for a retention period and consumers can replay.',
      },
      {
        question: 'In a consumer group, a message is delivered to…',
        options: ['Every worker in the group', 'One worker in the group', 'No worker until restart', 'The producer'],
        answer: 1,
        explanation: 'Groups share work; separate groups each get every message.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'redis-patterns',
    moduleId: 'm17',
    groupId: 'm17-distributed',
    title: 'Redis in Architecture: Cache, Queue, Rate Limiter, Sessions',
    summary: 'One in-memory data store, four common jobs, and the trade-offs of each.',
    kind: 'tool',
    difficulty: 'industry',
    estimatedMinutes: 25,
    prerequisites: ['caching-redis', 'horizontal-scaling'],
    related: ['rate-limiting', 'message-queues', 'performance-optimization', 'celery-task-queues'],
    keywords: ['redis', 'cache-aside', 'TTL', 'INCR', 'rate limiter', 'session store', 'queue', 'LPUSH', 'BRPOP', 'valkey', 'eviction'],
    learningObjectives: [
      'Implement cache-aside with TTL',
      'Build a distributed fixed-window rate limiter with INCR + EXPIRE',
      'Store sessions with expiry',
      'Use a list as a simple queue, and know Redis’s durability limits',
    ],
    what:
      '**Redis** is an in-memory key-value data store with rich data types (strings, hashes, lists, sets, sorted sets, streams) and sub-millisecond operations. Because every API instance can talk to the same Redis, it is the usual place for **shared, fast, temporary state** in a horizontally scaled system. (**Valkey** is an open-source fork with the same protocol, offered by several clouds.)',
    why:
      'Stateless API instances need somewhere shared to keep things like cached results, request counters, sessions and job queues. A database could do it, but Redis is much faster for these access patterns and has built-in expiry (TTL) and atomic operations.',
    how:
      '- **Cache (cache-aside)**: look up `product:1`; on a miss, query the DB and `SET` the result with a TTL. Next requests are served from memory.\n- **Rate limiter**: `INCR rate:<client>:<window>` is atomic across all instances; set `EXPIRE` on first hit; reject when the count exceeds the limit.\n- **Session store**: `HSET session:<random id>` with user data and an expiry; any instance can read it.\n- **Queue**: `LPUSH jobs` + `BRPOP jobs` for simple FIFO jobs; Streams (previous topic) when you need acks and consumer groups.\n- Also common: distributed locks, leaderboards (sorted sets), pub/sub notifications, deduplication sets for idempotency.',
    when:
      'Hot read paths, cross-instance counters/limits, short-lived state (sessions, OTP codes, idempotency keys), lightweight queues.',
    whenNot:
      'Redis is not your **source of truth** for important data by default: memory is limited, eviction policies may drop keys, and persistence (RDB snapshots/AOF) can lose recent writes depending on configuration. Keep authoritative data in PostgreSQL. Caching also introduces **staleness**, so invalidate or use short TTLs where correctness matters.',
    where:
      'Managed services: AWS ElastiCache/MemoryDB, Google Memorystore, Azure Cache for Redis, Upstash, Redis Cloud; self-hosted in Docker Compose.',
    analogy:
      'A whiteboard next to the filing cabinet. Fast to read and write, everyone in the office can see it, and you wipe old notes regularly. But the official records stay in the cabinet (the database).',
    explanation: [
      {
        heading: 'Cache invalidation basics',
        body: '- **TTL**: simplest; accept data up to N seconds stale.\n- **Delete on write**: when a product is updated, `DEL product:1` so the next read refreshes it.\n- **Stampede protection**: when a hot key expires, many requests may hit the DB at once; use a lock or slightly randomised TTLs.',
      },
      {
        heading: 'Async client in FastAPI',
        body: 'Use `redis.asyncio.Redis.from_url(url)` created once in lifespan and stored on `app.state`, then `await r.get(key)` in async endpoints. Close it on shutdown.',
      },
    ],
    examples: [
      {
        id: 'redis-four-patterns',
        title: 'Cache, rate limiter, session store and queue',
        language: 'python',
        filename: 'redis_patterns.py',
        code: `import json
import secrets
import time

import fakeredis  # stand-in for redis.Redis.from_url("redis://localhost:6379/0")

r = fakeredis.FakeRedis(decode_responses=True)


# ---------- 1) Cache (cache-aside) ----------
def slow_db_lookup(product_id: int) -> dict:
    time.sleep(0.2)  # pretend this is an expensive SQL query
    return {"id": product_id, "name": "Laptop", "price": 999}


def get_product(product_id: int) -> dict:
    key = f"product:{product_id}"
    if (cached := r.get(key)) is not None:
        return json.loads(cached)  # cache HIT
    product = slow_db_lookup(product_id)  # cache MISS
    r.set(key, json.dumps(product), ex=60)  # keep for 60 s (TTL)
    return product


for label in ("first call", "second call"):
    start = time.perf_counter()
    get_product(1)
    print(f"{label}: {(time.perf_counter() - start) * 1000:.0f} ms")


# ---------- 2) Rate limiter (fixed window: 3 requests / 60 s per client) ----------
def allow(client_id: str, limit: int = 3, window: int = 60) -> bool:
    key = f"rate:{client_id}:{int(time.time() // window)}"
    count = r.incr(key)  # atomic, safe across many API workers
    if count == 1:
        r.expire(key, window)
    return count <= limit


print("rate limit:", [allow("1.2.3.4") for _ in range(5)])


# ---------- 3) Session store ----------
session_id = secrets.token_urlsafe(16)
r.hset(f"session:{session_id}", mapping={"user_id": 42, "role": "admin"})
r.expire(f"session:{session_id}", 1800)  # 30 min idle timeout
print("session:", r.hgetall(f"session:{session_id}"), "ttl:", r.ttl(f"session:{session_id}"))

# ---------- 4) Simple queue (list) ----------
r.lpush("jobs", json.dumps({"task": "send_email", "to": "ada@example.com"}))
print("worker popped:", json.loads(r.brpop("jobs", timeout=1)[1]))`,
        lineByLine: [
          { lines: '16-22', text: 'Cache-aside: try Redis first; on a miss load from the DB and store as JSON with a 60-second TTL.' },
          { lines: '25-28', text: 'Time two calls: the first misses, the second hits.' },
          { lines: '32-37', text: 'Fixed-window limiter: one key per client per minute. INCR is atomic, so concurrent workers cannot both slip through; EXPIRE cleans up.' },
          { lines: '44-47', text: 'Session: unguessable ID (store it in a secure cookie), data in a hash, automatic expiry.' },
          { lines: '50-51', text: 'Queue: producer LPUSHes JSON; a worker BRPOPs (blocking pop) the oldest item.' },
        ],
        run: 'python redis_patterns.py',
        output: `first call: 204 ms
second call: 0 ms
rate limit: [True, True, True, False, False]
session: {'user_id': '42', 'role': 'admin'} ttl: 1800
worker popped: {'task': 'send_email', 'to': 'ada@example.com'}`,
        outputNote: 'Real output using fakeredis (same API as redis-py). With a real Redis server over the network, a cache hit typically takes well under a millisecond plus network latency.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using Redis as the only copy of important data.',
        why: 'Eviction or a restart without persistence loses it.',
        fix: 'Persist authoritative data in the database; treat Redis as derived/temporary.',
      },
      {
        mistake: 'Caching without TTL or invalidation.',
        why: 'Users see stale prices or permissions indefinitely.',
        fix: 'Always set a TTL and delete keys on writes that matter.',
      },
      {
        mistake: 'Exposing Redis to the internet without auth.',
        why: 'Open Redis instances are routinely compromised.',
        fix: 'Private network only, password/ACLs, TLS on managed services.',
      },
    ],
    bestPractices: [
      'Namespaced keys (`product:1`, `rate:ip:window`).',
      'Set a `maxmemory` policy appropriate to the use (e.g. allkeys-lru for pure caches).',
      'One client/pool per process created at startup.',
    ],
    realWorld:
      'A news site caches rendered article JSON for 30 seconds, keeps login sessions in Redis so any of 12 API instances can serve a user, rate-limits its comment endpoint with INCR, and runs background jobs through a Redis-backed task queue.',
    quiz: [
      {
        question: 'Why is INCR suitable for a distributed rate limiter?',
        options: ['It is slow', 'It is atomic, so concurrent instances get correct counts', 'It encrypts data', 'It never expires'],
        answer: 1,
        explanation: 'Atomic increments prevent races.',
      },
      {
        question: 'In cache-aside, what happens on a cache miss?',
        options: ['Return 404', 'Load from the database, store in cache with a TTL, return it', 'Crash', 'Wait for the cache to fill'],
        answer: 1,
        explanation: 'The application fills the cache lazily.',
      },
      {
        question: 'Should Redis be the source of truth for orders?',
        options: ['Yes, it is fastest', 'Usually no: keep authoritative data in a durable database', 'Only on weekends', 'Yes, if TTL is long'],
        answer: 1,
        explanation: 'Memory limits and persistence trade-offs.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'resilience-retries',
    moduleId: 'm17',
    groupId: 'm17-distributed',
    title: 'Resilience: Timeouts, Retries with Backoff, Circuit Breakers',
    summary: 'Survive flaky dependencies: always time out, retry carefully with exponential backoff and jitter, and fail fast with a circuit breaker.',
    kind: 'pattern',
    difficulty: 'industry',
    estimatedMinutes: 30,
    prerequisites: ['distributed-systems-fundamentals', 'python-exceptions'],
    related: ['idempotency-keys', 'microservices', 'external-api-integrations', 'health-checks'],
    keywords: ['resilience', 'timeout', 'retry', 'exponential backoff', 'jitter', 'circuit breaker', 'bulkhead', 'fallback', 'tenacity', 'thundering herd'],
    learningObjectives: [
      'Set timeouts on every network call',
      'Implement retries with exponential backoff and full jitter',
      'Implement a circuit breaker with closed/open/half-open states',
      'Know which errors are safe to retry',
    ],
    what:
      '**Resilience** is a system’s ability to keep working (perhaps degraded) when parts of it fail. Core patterns for calls to other services:\n\n- **Timeout**: give up waiting after N seconds.\n- **Retry with exponential backoff**: retry transient failures after growing delays (0.1 s, 0.2 s, 0.4 s…), with **jitter** (randomness) so many clients do not retry in sync.\n- **Circuit breaker**: after repeated failures, stop calling the dependency for a while ("open" the circuit) and fail fast; then let a trial request through ("half-open"); close again on success.\n- **Fallback**: return cached/default data when a non-critical dependency fails.\n- **Bulkhead**: limit concurrent calls per dependency so one slow service cannot consume all workers.',
    why:
      'Without timeouts, a hung dependency hangs your workers until none are left, so one slow service takes down everything that calls it (**cascading failure**). Naive immediate retries multiply traffic exactly when the dependency is struggling (**retry storm**). Circuit breakers give the failing service room to recover and give your users a fast error instead of a 30-second spinner.',
    how:
      '**Retry**: on a *retryable* error (connection error, timeout, 502/503/504, 429), wait `random(0, min(cap, base × 2^(attempt-1)))` and try again, up to a max attempts. Never retry 4xx validation errors. Only retry operations that are idempotent (GET, PUT, or POST with an idempotency key).\n\n**Circuit breaker state machine**:\n1. **Closed**: calls pass through; count consecutive failures.\n2. Failures ≥ threshold → **Open**: calls fail immediately with `CircuitOpenError` for `reset_timeout` seconds.\n3. After the timeout → **Half-open**: allow one trial call.\n4. Trial succeeds → Closed (reset count). Trial fails → Open again.',
    when:
      'Every call to another service, third-party API, or anything over the network that might be slow or flaky.',
    whenNot:
      'Do not retry non-idempotent operations without idempotency keys. Do not stack retries at every layer (client, gateway, service each retrying 3× = 27 attempts). Do not use long timeouts on user-facing paths.',
    where:
      'Libraries: **tenacity** (retries/backoff decorators), **stamina** (opinionated retries), httpx transports with retries for connection errors, **pybreaker/aiobreaker** (circuit breakers); service meshes (Istio/Envoy) and API gateways can apply them at the network level.',
    analogy:
      'A household fuse box. When a faulty appliance keeps drawing too much current, the breaker trips (open) to protect the whole house. After you fix it, you flip it back (half-open), and if all is fine it stays on (closed).',
    explanation: [
      {
        heading: 'Why jitter matters',
        body: 'If 1,000 clients fail at the same moment and all retry after exactly 1 s, 2 s, 4 s, they hit the recovering service in synchronised waves (a **thundering herd**). Randomising the delay ("full jitter": uniform between 0 and the backoff) spreads retries out. This approach is described in AWS’s architecture guidance on backoff and jitter.',
      },
      {
        heading: 'Timeouts in practice',
        body: '- httpx: `httpx.AsyncClient(timeout=httpx.Timeout(5.0, connect=2.0))`.\n- SQLAlchemy/psycopg: `connect_args={"connect_timeout": 3}` and statement timeouts in Postgres.\n- Redis: `socket_timeout=2`.\n- Keep the total budget below what the client waits (e.g. gateway timeout 30 s → your downstream calls must finish well before).',
      },
      {
        heading: 'With tenacity',
        body: '```python\nfrom tenacity import retry, stop_after_attempt, wait_random_exponential, retry_if_exception_type\n\n@retry(stop=stop_after_attempt(5),\n       wait=wait_random_exponential(multiplier=0.1, max=2),\n       retry=retry_if_exception_type(httpx.TransportError))\nasync def fetch_rates(): ...\n```',
      },
    ],
    examples: [
      {
        id: 'retry-and-breaker',
        title: 'Retry with full jitter + a small circuit breaker',
        language: 'python',
        filename: 'resilience.py',
        runnable: true,
        code: `import random
import time

random.seed(1)


# ---------------- Retry with exponential backoff + full jitter ----------------
def retry(func, *, attempts=5, base=0.1, cap=2.0, retry_on=(ConnectionError,), sleep=time.sleep):
    for attempt in range(1, attempts + 1):
        try:
            return func()
        except retry_on as e:
            if attempt == attempts:
                raise  # give up: let the caller handle it
            backoff = min(cap, base * 2 ** (attempt - 1))  # 0.1, 0.2, 0.4, 0.8...
            delay = random.uniform(0, backoff)  # "full jitter"
            print(f"  attempt {attempt} failed ({e}); retrying in {delay:.3f}s")
            sleep(delay)


calls = {"n": 0}


def flaky_service():
    calls["n"] += 1
    if calls["n"] < 4:
        raise ConnectionError("connection reset")
    return "payment accepted"


print("retry result:", retry(flaky_service, sleep=lambda s: None))


# ---------------- Circuit breaker ----------------
class CircuitOpenError(Exception):
    pass


class CircuitBreaker:
    def __init__(self, failure_threshold=3, reset_timeout=30.0, clock=time.monotonic):
        self.failure_threshold = failure_threshold
        self.reset_timeout = reset_timeout
        self.clock = clock
        self.failures = 0
        self.state = "closed"
        self.opened_at = 0.0

    def call(self, func):
        if self.state == "open":
            if self.clock() - self.opened_at >= self.reset_timeout:
                self.state = "half-open"  # let ONE trial request through
            else:
                raise CircuitOpenError("circuit open: failing fast")
        try:
            result = func()
        except Exception:
            self.failures += 1
            if self.state == "half-open" or self.failures >= self.failure_threshold:
                self.state, self.opened_at = "open", self.clock()
            raise
        self.failures, self.state = 0, "closed"  # success resets everything
        return result


now = {"t": 0.0}
breaker = CircuitBreaker(failure_threshold=3, reset_timeout=30, clock=lambda: now["t"])
service_up = False


def recommendation_service():
    if not service_up:
        raise TimeoutError("timed out after 2s")
    return ["book A", "book B"]


for i in range(1, 6):
    try:
        breaker.call(recommendation_service)
    except Exception as e:
        print(f"call {i}: {type(e).__name__}: {e} -> state={breaker.state}")

now["t"] = 31  # 31 seconds later the service has recovered
service_up = True
print("after cooldown:", breaker.call(recommendation_service), "-> state=" + breaker.state)`,
        lineByLine: [
          { lines: '8-18', text: '`retry` calls `func`; on a retryable exception it computes the exponential backoff (capped) and sleeps a random time up to it. The last failure is re-raised.' },
          { lines: '8', text: '`sleep` is injectable so the demo (and tests) run instantly; production uses `time.sleep` or `await asyncio.sleep` in async code.' },
          { lines: '24-28', text: 'A fake service that fails three times, then succeeds.' },
          { lines: '35-62', text: 'Circuit breaker. `clock` is injectable so we can simulate time passing.' },
          { lines: '47-51', text: 'Open state: fail fast until reset_timeout elapses, then move to half-open.' },
          { lines: '52-58', text: 'Count failures; trip open at the threshold, or immediately if the half-open trial fails.' },
          { lines: '59-60', text: 'Any success closes the circuit and resets the counter.' },
          { lines: '74-78', text: 'Five calls while the service is down: three real timeouts, then fast failures.' },
          { lines: '80-82', text: 'After the cooldown the trial call succeeds and the circuit closes.' },
        ],
        output: `  attempt 1 failed (connection reset); retrying in 0.013s
  attempt 2 failed (connection reset); retrying in 0.169s
  attempt 3 failed (connection reset); retrying in 0.306s
retry result: payment accepted
call 1: TimeoutError: timed out after 2s -> state=closed
call 2: TimeoutError: timed out after 2s -> state=closed
call 3: TimeoutError: timed out after 2s -> state=open
call 4: CircuitOpenError: circuit open: failing fast -> state=open
call 5: CircuitOpenError: circuit open: failing fast -> state=open
after cooldown: ['book A', 'book B'] -> state=closed`,
        outputNote: 'Real output (Python 3.13, seed 1). Each delay is random but never above its backoff cap (0.1, 0.2, 0.4 s). Calls 4–5 failed instantly without touching the dead service.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'No timeout on outgoing HTTP calls.',
        why: 'A hung dependency ties up workers until the whole API stops responding.',
        fix: 'Set explicit connect/read timeouts everywhere.',
      },
      {
        mistake: 'Retrying immediately in a tight loop.',
        why: 'Hammers a struggling service and makes the outage longer.',
        fix: 'Exponential backoff with jitter and a max attempts limit.',
      },
      {
        mistake: 'Retrying POST /payments without an idempotency key.',
        why: 'A lost response + retry = double charge.',
        fix: 'Only retry idempotent operations; add idempotency keys.',
      },
    ],
    bestPractices: [
      'Timeout everything; retry only transient errors; cap attempts.',
      'One retry layer, preferably closest to the call.',
      'Circuit-break non-critical dependencies and provide fallbacks.',
      'Monitor retry counts and breaker state; they are early warnings.',
    ],
    realWorld:
      'An e-commerce product page calls a recommendation service. When that service degraded, the circuit opened after 5 failures and the page simply hid the "You may also like" section. Page latency stayed normal and sales were unaffected.',
    quiz: [
      {
        question: 'What does jitter add to exponential backoff?',
        options: ['Longer timeouts', 'Randomness so clients do not retry in sync', 'Encryption', 'More attempts'],
        answer: 1,
        explanation: 'It prevents thundering herds.',
      },
      {
        question: 'In the open state, a circuit breaker…',
        options: ['Sends all calls', 'Fails calls immediately without calling the dependency', 'Retries forever', 'Restarts the service'],
        answer: 1,
        explanation: 'Fail fast and give the dependency time to recover.',
      },
      {
        question: 'Which error should generally NOT be retried?',
        options: ['Connection reset', '503 Service Unavailable', '422 validation error', 'Timeout on an idempotent GET'],
        answer: 2,
        explanation: 'A bad request will fail the same way again.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'idempotency-keys',
    moduleId: 'm17',
    groupId: 'm17-distributed',
    title: 'Idempotency and the Idempotency-Key Header',
    summary: 'Make retries safe: the same request sent twice has the same effect as once, using a client-supplied key.',
    kind: 'pattern',
    difficulty: 'industry',
    estimatedMinutes: 25,
    prerequisites: ['http-methods', 'distributed-systems-fundamentals', 'fastapi-headers'],
    related: ['resilience-retries', 'message-queues', 'redis-patterns'],
    keywords: ['idempotency', 'idempotent', 'Idempotency-Key', 'retry safety', 'duplicate requests', 'exactly once', 'payments'],
    learningObjectives: [
      'Define idempotency and know which HTTP methods are idempotent by definition',
      'Implement an Idempotency-Key header for POST in FastAPI',
      'Detect key reuse with a different body',
      'Handle storage, expiry and concurrent duplicates in production',
    ],
    what:
      'An operation is **idempotent** if doing it many times has the same effect as doing it once. `GET`, `PUT` (replace) and `DELETE` are idempotent by HTTP definition; `POST` (create) is not: two POSTs create two orders.\n\nThe **Idempotency-Key pattern** makes POST safe to retry: the client generates a unique key (e.g. a UUID) for each *logical* operation and sends it in an `Idempotency-Key` header. The server stores the key with the response. If the same key arrives again, it **returns the stored response instead of doing the work again**.',
    why:
      'Networks drop responses (see *Distributed Systems Fundamentals*). A mobile app that times out on "Pay $50" must be able to retry without charging twice. Queues deliver messages more than once. Users double-click buttons. Idempotency turns "at-least-once" into "effectively once".',
    how:
      '1. Client creates a key once per operation (not per attempt) and resends the same key on retries.\n2. Server receives `POST /payments` with `Idempotency-Key: k`.\n3. It computes a **fingerprint** (hash) of the request body.\n4. If `k` is unknown: do the work, store `(k → fingerprint, status, response)` with an expiry (e.g. 24 h), return the response.\n5. If `k` is known with the same fingerprint: return the stored response (optionally with a header like `Idempotent-Replayed: true`).\n6. If `k` is known with a **different** body: reject (422/409), because the client is misusing the key.\n7. **Concurrency**: two simultaneous requests with the same key must not both do the work; reserve the key atomically first (Redis `SET key value NX EX 86400` or a DB row with a UNIQUE constraint), and make the second request wait or get 409 "in progress".',
    when:
      'Any non-idempotent operation with real-world side effects: payments, orders, sending messages, creating accounts; and every message-queue consumer.',
    whenNot:
      'Unnecessary for naturally idempotent operations (GET, PUT of a full resource, `SET status = shipped`). Do not use keys forever: expire them.',
    where:
      'Stripe, Adyen and many payment APIs support `Idempotency-Key`; an IETF draft standardises the header for HTTP APIs.',
    analogy:
      'An elevator button. Pressing it five times does not call five elevators; the system remembers "already requested" and the result is the same as one press.',
    explanation: [
      {
        heading: 'Naturally idempotent designs',
        body: 'Sometimes you can avoid keys by design: use client-generated IDs with `PUT /orders/{uuid}` (create-or-replace), or unique constraints (one payment per `order_id`) so duplicates fail harmlessly. For consumers, store processed message IDs in a table with a unique index.',
      },
      {
        heading: 'Production storage',
        body: '- **Redis**: `SET idem:{key} "in-progress" NX EX 86400` reserves atomically; overwrite with the final response when done.\n- **PostgreSQL**: an `idempotency_keys` table with `key` as primary key, written in the **same transaction** as the business data, which guarantees both or neither.\n- Scope keys per user/client so different clients cannot collide.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'A retried payment with an Idempotency-Key',
      actors: [
        { id: 'app', label: 'Mobile app', icon: 'Smartphone', color: 'sky' },
        { id: 'api', label: 'Payments API', icon: 'Server', color: 'emerald' },
        { id: 'store', label: 'Key store', icon: 'Database', color: 'orange' },
      ],
      steps: [
        { from: 'app', to: 'api', label: 'POST /payments (key k1)', detail: 'First attempt.', payload: 'Idempotency-Key: k1\n{"amount": 500}' },
        { from: 'api', to: 'store', label: 'reserve k1, charge, save response', detail: 'Key is new: the charge happens once and the response is stored.' },
        { from: 'api', to: 'app', label: '201 (lost in network!)', detail: 'The response never reaches the phone.', error: true },
        { from: 'app', to: 'api', label: 'retry POST (same key k1)', detail: 'The app times out and retries with the SAME key.' },
        { from: 'api', to: 'store', label: 'lookup k1 → found', detail: 'Same fingerprint → no new charge.' },
        { from: 'api', to: 'app', label: '201 replayed', detail: 'Identical response; the customer was charged exactly once.' },
      ],
    },
    examples: [
      {
        id: 'idempotency-key-fastapi',
        title: 'Idempotency-Key for POST /payments',
        language: 'python',
        filename: 'idem.py',
        code: `import hashlib
import json
import uuid
from typing import Annotated

from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel

app = FastAPI()

# key -> (fingerprint of request body, saved status, saved body)
# Use Redis or a DB table with a UNIQUE key + TTL (e.g. 24 h) in production.
IDEMPOTENCY_STORE: dict[str, tuple[str, int, dict]] = {}
PAYMENTS: list[dict] = []


class PaymentIn(BaseModel):
    amount: int
    currency: str = "USD"


@app.post("/payments", status_code=201)
def create_payment(
    payment: PaymentIn,
    idempotency_key: Annotated[str, Header(min_length=8, max_length=100)],
):
    fingerprint = hashlib.sha256(
        json.dumps(payment.model_dump(), sort_keys=True).encode()
    ).hexdigest()

    if idempotency_key in IDEMPOTENCY_STORE:
        saved_fp, saved_status, saved_body = IDEMPOTENCY_STORE[idempotency_key]
        if saved_fp != fingerprint:
            raise HTTPException(422, "Idempotency-Key reused with a different request body")
        # Replay: same answer, NO second charge
        return JSONResponse(saved_body, status_code=saved_status, headers={"Idempotent-Replayed": "true"})

    record = {"payment_id": str(uuid.uuid4())[:8], **payment.model_dump()}
    PAYMENTS.append(record)  # the side effect - must happen once
    IDEMPOTENCY_STORE[idempotency_key] = (fingerprint, 201, record)
    return record`,
        lineByLine: [
          { lines: '14-15', text: 'In-memory stores for the demo. With several workers/instances this MUST be shared (Redis/DB).' },
          { lines: '26', text: '`Header()` reads the `Idempotency-Key` header (underscores become hyphens automatically). It is required and length-checked.' },
          { lines: '28-30', text: 'Fingerprint of the body, so we can detect the same key used for a different request.' },
          { lines: '32-37', text: 'Known key: reject mismatched bodies; otherwise replay the stored status and body with a marker header.' },
          { lines: '39-42', text: 'New key: perform the side effect once, store the result, return it.' },
        ],
        executionSteps: [
          'First POST with key "order-7f3a-attempt": key unknown → payment created → stored.',
          'Retry with same key and body: found, fingerprints match → stored response replayed, no new payment.',
          'Same key, different amount: fingerprint mismatch → 422.',
          'No key: FastAPI rejects the request with 422 (header required).',
        ],
        run: 'python idem_test.py',
        output: `201 {'payment_id': '77ff2c50', 'amount': 500, 'currency': 'USD'}
201 {'payment_id': '77ff2c50', 'amount': 500, 'currency': 'USD'} replayed: true
payments actually created: 1
422 {'detail': 'Idempotency-Key reused with a different request body'}
422 Field required ['header', 'idempotency-key']`,
        outputNote: 'Real TestClient output; the payment_id is random per run. Not shown: concurrent duplicates. In production reserve the key atomically (Redis SET NX or a UNIQUE insert) before doing the work.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Client generating a new key for every retry.',
        why: 'Each attempt looks like a new operation, so there is no protection.',
        fix: 'Generate the key once per logical operation and reuse it on retries.',
      },
      {
        mistake: 'Storing keys in process memory with multiple workers.',
        why: 'The retry may hit another worker that never saw the key.',
        fix: 'Shared store (Redis/DB).',
      },
      {
        mistake: 'Check-then-act without atomicity.',
        why: 'Two concurrent requests both see "key unknown" and both charge.',
        fix: 'Atomic reservation (SET NX / INSERT with UNIQUE) before the side effect.',
      },
    ],
    bestPractices: [
      'Require keys on money-moving and message-sending endpoints.',
      'Store the key and business data in the same transaction when possible.',
      'Expire keys (24 h is common) and scope them per client.',
      'Make queue consumers idempotent by message ID.',
    ],
    realWorld:
      'A ride-hailing app sends `Idempotency-Key: <uuid>` with every "request ride" call. On flaky mobile networks the app retries up to three times; the backend guarantees one ride request per key, so drivers never receive duplicates.',
    quiz: [
      {
        question: 'Which HTTP method is NOT idempotent by definition?',
        options: ['GET', 'PUT', 'DELETE', 'POST'],
        answer: 3,
        explanation: 'POST typically creates a new resource each time.',
      },
      {
        question: 'What should the server do when a known key arrives with the same body?',
        options: ['Process it again', 'Return the stored response without repeating the side effect', 'Return 500', 'Delete the key'],
        answer: 1,
        explanation: 'That is the replay behaviour.',
      },
      {
        question: 'Why fingerprint the request body?',
        options: ['For compression', 'To detect the same key reused for a different request', 'To encrypt it', 'FastAPI requires it'],
        answer: 1,
        explanation: 'Key reuse with different data is a client bug and must be rejected.',
      },
    ],
  },
];
