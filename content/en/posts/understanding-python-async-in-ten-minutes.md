---
title: Understanding Python Async in 10 Minutes
description: "Why do two awaited Python coroutines still run in sequence? Compare timings and see how asyncio.gather and TaskGroup handle failures in concurrent tasks."
date: 2025-05-09
categories: [programming]
tags: [python, async]
cover: https://images.unsplash.com/photo-1605379399642-870262d3d051?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

In this post, we'll look at how to use asynchronous programming in Python. The focus is on practical usage rather than diving deep into low-level internals.

## Key Concepts

- **Coroutine**: A special function defined with `async def` that can be paused and resumed asynchronously.
- **Event loop**: The core of Python's `asyncio` runtime, responsible for scheduling and driving coroutines.
- **Future**: A low-level object representing the eventual result of an asynchronous operation.
- **Task**: A wrapper around a coroutine (and a subclass of `Future`) that lets the event loop schedule it and supports operations like cancellation.

Creating and context-switching OS processes or threads is relatively expensive and can become a bottleneck under high load. Coroutines are much smaller execution units managed inside the program itself. Because they avoid OS-level context switching, they are extremely lightweight—you can easily run thousands or tens of thousands of coroutines at once, which is impractical with threads or processes.

Despite sounding mysterious, a coroutine is not all that different from a regular function. What gives Python coroutines their concurrency is the event loop. When a normal function waits for 1 second, everything after it must wait too—execution moves in a straight line. When a coroutine running on an event loop has to wait for 1 second, the event loop pauses it, picks up another ready coroutine, and returns to the first one once the second has elapsed. Execution keeps cycling through ready work, which is why it's called an event loop.

Keep in mind that an event loop provides single-threaded **concurrency**, not multi-core **parallelism**. For I/O-bound work such as network requests or disk reads, the CPU spends most of its time waiting on external data, so the event loop can use that idle time to advance other tasks. For CPU-bound work such as file compression, the CPU stays busy the entire time and the event loop has no room to switch to other tasks. To speed up multiple CPU-bound tasks at the same time in standard CPython, you typically need multiple processes (or Python 3.13+'s experimental free-threaded mode) to take advantage of multiple CPU cores.

## Running Async Code

There are three basic rules when working with coroutines:

1. Marking a function with `async def` turns it into a coroutine function.
2. Calling a coroutine function returns a coroutine object without executing its body. To run it and get the result, you must `await` it.
3. `await` cannot be used inside a regular function; it is only valid inside a coroutine.

Naturally, calling a coroutine requires its caller to also be `async`, bubbling all the way up to your top-level `main()` function. So how do you kick off `main()`? With `asyncio.run()`, which creates an event loop, runs the coroutine to completion, and cleans up the loop. Running your `main` coroutine is the standard and intended way to use `asyncio.run()`.

You might wonder whether you can call `asyncio.run()` repeatedly from synchronous code to avoid marking callers as `async`. Technically you can, but `asyncio.run()` manages the full lifecycle of an event loop. Rather than repeatedly creating and tearing down event loops, it is much better to pass a single entry-point coroutine to `asyncio.run()`.

```py
import asyncio


async def task1():
    await asyncio.sleep(2)
    return 42


async def main():
    rst = await task1()
    print(rst)


if __name__ == "__main__":
    asyncio.run(main())
# 42
```

## Concurrency

### Comparing Execution Patterns

Let's start with a benchmark example (make sure to install `loguru` before running it) that compares several ways of executing tasks. When you run it, notice that `async_sequential_tasks()` still takes 2 seconds—the exact same time as the synchronous version. Aren't coroutines supposed to run concurrently? Why didn't they?

```py
import asyncio
import time
from functools import wraps

from loguru import logger


def sync_task(f: float):
    time.sleep(f)
    return "foo"


async def async_task(f: float):
    await asyncio.sleep(f)
    return "bar"


def measure_time(func):
    @wraps(func)
    def sync_wrapper(*args, **kwargs):
        start_time = time.perf_counter()
        result = func(*args, **kwargs)
        end_time = time.perf_counter()
        logger.info(f"{func.__name__} used: {end_time - start_time:.4f} seconds.")
        return result

    @wraps(func)
    async def async_wrapper(*args, **kwargs):
        start_time = time.perf_counter()
        result = await func(*args, **kwargs)
        end_time = time.perf_counter()
        logger.info(f"{func.__name__} used: {end_time - start_time:.4f} seconds.")
        return result

    if asyncio.iscoroutinefunction(func):
        return async_wrapper
    else:
        return sync_wrapper


@measure_time
def sequential_tasks():
    r1 = sync_task(0.5)
    r2 = sync_task(1.5)
    logger.info([r1, r2])


@measure_time
async def async_sequential_tasks():
    r1 = await async_task(0.5)
    r2 = await async_task(1.5)
    logger.info([r1, r2])


@measure_time
async def parallel_tasks():
    r1, r2 = await asyncio.gather(async_task(0.5), async_task(1.5))
    logger.info([r1, r2])


@measure_time
async def parallel_tasks_using_task_group():
    async with asyncio.TaskGroup() as tg:
        r1 = tg.create_task(async_task(0.5))
        r2 = tg.create_task(async_task(1.5))
    logger.info([r1.result(), r2.result()])


async def main():
    sequential_tasks()
    await async_sequential_tasks()
    await parallel_tasks()
    await parallel_tasks_using_task_group()


if __name__ == "__main__":
    asyncio.run(main())

# 23:32:32.565 | INFO     | __main__:sequential_tasks:45 - ['foo', 'foo']
# 23:32:32.565 | INFO     | __main__:sync_wrapper:24 - sequential_tasks used: 2.0011 seconds.
# 23:32:34.568 | INFO     | __main__:async_sequential_tasks:52 - ['bar', 'bar']
# 23:32:34.568 | INFO     | __main__:async_wrapper:32 - async_sequential_tasks used: 2.0031 seconds.
# 23:32:36.069 | INFO     | __main__:parallel_tasks:58 - ['bar', 'bar']
# 23:32:36.069 | INFO     | __main__:async_wrapper:32 - parallel_tasks used: 1.5007 seconds.
# 23:32:37.571 | INFO     | __main__:parallel_tasks_using_task_group:66 - ['bar', 'bar']
# 23:32:37.571 | INFO     | __main__:async_wrapper:32 - parallel_tasks_using_task_group used: 1.5020 seconds.
```

The reason is straightforward: `await` suspends the current coroutine, yields control back to the event loop, and does not resume until the awaited coroutine finishes. If you `await` two coroutines one after another, the second one doesn't even start until the first one completes—making them effectively sequential. To run coroutines concurrently, you need to schedule them together.

### `gather`

`asyncio.gather()` runs multiple coroutines concurrently and collects their return values. When `return_exceptions=True` is passed, an exception raised by one coroutine won't immediately abort the rest; instead, the exception object is returned in the results list alongside normal values. Awaiting `gather()` waits until all passed coroutines have finished.

Choose `gather()` when you want to run multiple coroutines concurrently and let the remaining ones keep going even if one fails.

### `TaskGroup`

Python 3.11 introduced `asyncio.TaskGroup`, shown in the example above. It brings modern structured concurrency to Python: tasks added via `tg.create_task()` are scheduled immediately without awaiting them one by one, and the `async with` block exits only after every task has finished. You can keep adding new tasks to the group until the last task completes, and retrieve each result afterward with `task.result()`. If any task raises an exception, the remaining tasks are automatically cancelled and the group raises an `ExceptionGroup` (or `BaseExceptionGroup`) wrapping the failure(s).

Use `TaskGroup` when you want related tasks to fail fast together—if one breaks, cancel the rest. For a single background task, `asyncio.create_task()` is enough; for a group of related tasks, `TaskGroup` is usually the cleaner choice.

Why do we need `Task` in addition to coroutines if a task just wraps a coroutine? Because a coroutine is only the basic unit of execution. Higher-level operations like concurrent scheduling, status checks, and cancellation require a `Task`. Underneath both sits `Future` (`Task` inherits from `Future`), though `Future` is a low-level primitive you rarely need directly. Coroutines, Tasks, and Futures are all *awaitables* and can be used with `await`.

### Blocking I/O

`asyncio` only runs non-blocking I/O asynchronously—meaning libraries explicitly designed for async, such as `httpx`. Traditional synchronous libraries like `requests` perform blocking I/O. To avoid stalling the event loop when calling blocking code, offload it to a worker thread with `asyncio.to_thread()`. Because standard CPython has the GIL, `to_thread()` is primarily suited for I/O-bound work; Python implementations without a GIL (such as Jython or IronPython) or Python 3.13+ free-threaded builds do not have this limitation.

In the example below, `time.sleep()` simulates blocking I/O that pauses the entire OS thread, so we wrap it with `to_thread()`. By contrast, `asyncio.sleep()` is non-blocking and yields cleanly to the event loop.

```py
import asyncio
import time

from loguru import logger


def blocking_io(n: int):
    time.sleep(1)
    return 42 + n


async def main():
    logger.info("task started")
    result = await asyncio.to_thread(blocking_io, 42)
    logger.info(result)


if __name__ == "__main__":
    asyncio.run(main())
```

## Exception Handling

### Exception Handling Example

Since timeouts and task cancellations also surface as exceptions in `asyncio`, let's walk through all of them in a single example.

```py
import asyncio
from random import choice

from loguru import logger


async def number_task(n: int):
    wait_seconds = choice([1, 2, 3, 4, 5]) * 0.5
    await asyncio.sleep(wait_seconds)
    if n == 2:
        raise ValueError(f"Met invalid value {n}")
    return n


async def very_long_work():
    logger.info("very long work started")
    await asyncio.sleep(3600)
    print("SO SO SO SO SO LONG")


async def timeout():
    try:
        await asyncio.wait_for(very_long_work(), timeout=2)
    except TimeoutError:
        logger.error("timeout error: the task took too long")


async def handle_exceptions():
    tasks = [number_task(n) for n in range(5)]
    logger.info("gather tasks started")
    results = await asyncio.gather(*tasks, return_exceptions=True)

    numbers = []
    exceptions = []
    for result in results:
        if isinstance(result, Exception):
            exceptions.append(result)
        else:
            numbers.append(result)

    logger.info(numbers)
    logger.error(exceptions)


async def task_group_with_exceptions():
    try:
        logger.info("task group started")
        async with asyncio.TaskGroup() as tg:
            for i in range(5):
                tg.create_task(number_task(i))
    except* ValueError as eg:
        logger.error(eg)
        logger.error(eg.exceptions)


async def cancellation():
    task = asyncio.create_task(very_long_work())
    await asyncio.sleep(1)
    task.cancel()
    await asyncio.sleep(1)
    try:
        await task
    except asyncio.CancelledError:
        logger.info("Task was cancelled")


async def main():
    await timeout()
    await cancellation()
    await handle_exceptions()
    await task_group_with_exceptions()


if __name__ == "__main__":
    asyncio.run(main())
```

### Timeouts

`asyncio.wait_for()` enforces a timeout on an awaitable. If time runs out, the task is cancelled automatically and `TimeoutError` is raised. If you want to be notified of a timeout without cancelling the underlying work, first create and keep a reference to the task with `asyncio.create_task()`, then wrap it in `asyncio.shield()` so external cancellation does not propagate directly into it.

### Cancellation

Once a coroutine is wrapped in a `Task`, you can cancel it manually with `task.cancel()`, which raises `CancelledError` inside the task. Inside a `TaskGroup`, cancelling an individual task does not abort the rest of the group—only exceptions other than `CancelledError` trigger group-wide cancellation. Likewise, `CancelledError` is not wrapped into the `ExceptionGroup` raised by a `TaskGroup`.

With these semantics in mind, you can pick either `gather()` or `TaskGroup` depending on how failures should propagate.

### Separating Results and Exceptions

When calling `gather(..., return_exceptions=True)`, results and exceptions arrive in the same list. In practice, you usually split them apart—as in `handle_exceptions()` above—and handle each group separately.

### Exceptions in a `TaskGroup`

A failing `TaskGroup` raises an `ExceptionGroup`, whose `.exceptions` attribute holds the individual sub-exceptions. On Python 3.11+, you can also use the `except*` syntax shown above to catch and handle specific exception types cleanly from the group.

## Putting It All Together

To wrap up, here is a real-world script that scrapes projects listed in `awesome-dotnet` and ranks the top 10 by GitHub stars. Using `httpx`, it fetches star counts for hundreds of repositories in just a few seconds, complete with a progress bar:

<https://github.com/techstay/study-notes/blob/main/python/thirdparty-libraries/crawler/awesome_dotnet.py>
