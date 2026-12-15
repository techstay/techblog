---
title: 10分でわかる Python の非同期プログラミング
description: "Python で async と await を書いたのに、なぜ2つのタスクが順番に実行されるのか？計測サンプルで逐次実行と並行実行を比較し、asyncio.gather と TaskGroup が例外をどう扱うか解説します。"
date: 2025-05-09
categories: [programming]
tags: [python, async]
cover: https://images.unsplash.com/photo-1605379399642-870262d3d051?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

この記事では、Python で非同期プログラミングをどう使うかを紹介します。実践的な使い方に焦点を当てるため、低レイヤーの内部実装にはあまり深入りしません。

## 基本概念

- **コルーチン（Coroutine）**：`async def` で定義される特殊な関数で、非同期に中断・再開できる処理単位です。
- **イベントループ（Event Loop）**：Python 非同期処理の中核で、コルーチンのスケジューリングと実行を担当します。
- **Future**：非同期操作の最終的な結果を表す低レベルオブジェクトです。
- **タスク（Task）**：コルーチンをラップする `Future` のサブクラスで、イベントループによる並行スケジュールやキャンセル操作をサポートします。

OS のプロセスやスレッドを生成・コンテキストスイッチする処理はコストが高く、高負荷環境ではボトルネックになりやすいものです。一方、コルーチンはプログラム内部で管理されるより小さな実行単位であり、OS レベルのコンテキストスイッチを伴わないため非常に軽量です。数千〜数万のコルーチンを同時に走らせることも容易で、これはプロセスやスレッドでは難しい領域です。

コルーチンは魔法のように聞こえるかもしれませんが、実体は通常の関数と大きく変わりません。Python のコルーチンに並行処理の力を与えているのがイベントループです。通常の関数で 1 秒待つ場合、後続のコードもすべて待たされ、実行は一直線に進みます。しかしイベントループ上で動くコルーチンが 1 秒待機するとき、イベントループはそのコルーチンを一時停止し、別の実行可能なコルーチンへ切り替えます。そして 1 秒後に元のコルーチンを再開します。実行可能な処理をぐるぐる巡回しながら進めるため、「イベントループ」と呼ばれます。

注意したいのは、イベントループが実現するのはシングルスレッド内の**並行処理（concurrency）**であり、マルチコアで同時実行する**並列処理（parallelism）**ではないという点です。ネットワーク通信やファイル読み書きといった I/O バウンドな処理では、CPU は外部データの到着を待っているだけなので、イベントループがその空き時間に別のタスクを進められます。一方、ファイル圧縮のような CPU バウンドな処理では CPU が常に占有されるため、イベントループが別タスクへ切り替える余地がありません。標準の CPython で複数の CPU バウンド処理を高速化したい場合は、通常マルチプロセス（または Python 3.13 以降の実験的なフリースレッドモード）を使ってマルチコアを活用する必要があります。

## 非同期コードの実行

コルーチンを扱う際の基本ポイントは次の 3 つです。

1. 関数に `async` キーワードを付けるとコルーチン関数になる。
2. コルーチン関数を普通に呼び出すとコルーチンオブジェクトが返るだけで実行されない。実行して結果を得るには `await` が必要。
3. `await` は通常の関数内では使えず、コルーチンの中でのみ使える。

コルーチンを呼び出すには呼び出し元も `async` にする必要があり、最終的にエントリーポイントの `main` 関数もコルーチンになります。では `main` コルーチンはどう起動するのでしょうか？答えは `asyncio.run` です。イベントループを作成してコルーチンを実行し、終了後にクリーンアップまで行ってくれます。`main` コルーチンの起動こそが `asyncio.run` の最も一般的で正しい使い方です。

呼び出し元を `async` にしないために何度も `asyncio.run` を呼ぶことも技術的には可能ですが、そのたびにイベントループの生成と破棄が繰り返されてしまいます。`asyncio.run` は非同期プログラム全体のエントリーポイントとして 1 回呼ぶ設計になっています。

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

## 並行実行

### 実行パターンの比較コード

まず次のコード例を見てみましょう（実行前にサードパーティ製ログライブラリ `loguru` のインストールが必要です）。いくつかのコルーチン実行方法を比較しています。実行してみると、`async_sequential_tasks()` が 2 秒かかり、同期的な逐次実行と変わらないことに気づくはずです。コルーチンは並行に動くはずではなかったのでしょうか？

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

理由はシンプルです。`await` は現在のコルーチンを一時停止してイベントループに制御を返し、待機先のコルーチンが完了するまで次の行へ進みません。そのため、2 つのコルーチンを順に `await` すると、1 つ目が終わってから 2 つ目が始まることになり、実質的に逐次実行と同じになります。並行に動かすには、複数のコルーチンをまとめてスケジュールする仕組みが必要です。

### `gather`

`asyncio.gather` は複数のコルーチンを並行実行し、戻り値をまとめて取得する関数です。`return_exceptions=True` を指定すると、いずれかのコルーチンで例外が発生してもすぐには中断せず、例外オブジェクトを結果リストに含めて最後まで実行します。`gather` を `await` すると、渡したすべてのコルーチンが完了した時点で戻ります。

1 つのタスクが失敗しても他のタスクを継続させたい場合は、`gather` を選びましょう。

### `TaskGroup`

Python 3.11 で導入された `asyncio.TaskGroup` は、構造化並行性（structured concurrency）に基づいたモダンなタスク管理手段です。`tg.create_task()` で追加したタスクは個別に `await` しなくても即座にスケジュールされ、すべてのタスクが完了したタイミングで `async with` ブロックを抜けます。最後のタスクが終わる前であれば追加でタスクを投入でき、ブロック終了後に各タスクの `result()` で結果を取得できます。いずれかのタスクが例外を送出すると、残りのタスクは自動的にキャンセルされ、`ExceptionGroup`（または `BaseExceptionGroup`）として送出されます。

関連するタスク群をまとめて動かし、1 つでも失敗したら全体を止めたい場合は `TaskGroup` が最適です。単発のバックグラウンドタスクには `asyncio.create_task`、関連する複数タスクには `TaskGroup` と使い分けるとすっきり書けます。

ところで、コルーチンに加えてなぜ `Task` が必要なのでしょうか？コルーチンはあくまで最小の実行単位にすぎず、並行スケジューリングや状態確認、キャンセルといった高度な操作を行うには `Task` によるラップが不可欠だからです。さらにその基底には `Future` があり（`Task` は `Future` を継承）、普段直接触る機会は少ないものの、コルーチン・`Task`・`Future` の 3 つはいずれも `await` 可能なオブジェクト（awaitable）です。

### ブロッキング I/O の扱い

`asyncio` が非同期に扱えるのは、`httpx` のように非同期対応を明示したノンブロッキング I/O ライブラリだけです。`requests` のような従来の同期ライブラリはブロッキング I/O を行います。こうした処理でイベントループを止めないためには、`asyncio.to_thread` を使って別スレッドへ逃がします。標準の CPython には GIL があるため `to_thread` は主に I/O バウンド処理向けですが、GIL のない Python 実装（Jython、IronPython など）や Python 3.13 以降のフリースレッドビルドではこの制約を受けません。

下の例では、スレッド全体を停止させる `time.sleep` をブロッキング I/O に見立てて `to_thread` で実行しています。一方、`asyncio.sleep` は非同期対応のためイベントループをブロックしません。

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

## 例外処理

### 例外・タイムアウト・キャンセルの例

タスクのタイムアウトやキャンセルも例外として表現されるため、まとめて 1 つのサンプルで確認しましょう。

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

### タイムアウト

`asyncio.wait_for` を使うと、指定時間を超過した時点でタスクを自動キャンセルし、`TimeoutError` を送出できます。タイムアウトだけ検知して内部タスクの実行は止めたくない場合は、まず `asyncio.create_task` でタスクを作って参照を保持し、その上から `asyncio.shield` で包むことで外側のキャンセル伝播を防げます。

### タスクのキャンセル

コルーチンを `Task` にしておけば、`task.cancel()` で手動キャンセルでき、タスク内では `CancelledError` が発生します。`TaskGroup` 内で個別のタスクをキャンセルしても他のタスクは中断されず、`CancelledError` 以外の例外だけがグループ全体を停止させます。また、`CancelledError` は `ExceptionGroup` にもラップされません。

この挙動の違いを踏まえて、要件に応じて `gather` と `TaskGroup` を使い分けられます。

### 結果と例外を分けて処理する

`gather(..., return_exceptions=True)` を使うと、正常な戻り値と例外オブジェクトが同じリストに入って返ってきます。実務では上の `handle_exceptions()` のように両者を振り分けて個別に処理するのが定石です。

### `TaskGroup` の例外

`TaskGroup` でエラーが起きると `ExceptionGroup` が送出され、`.exceptions` 属性から個々の子例外を取り出せます。Python 3.11 以降では上のサンプルのように `except*` 構文を使って、特定の例外型ごとにスマートに捕捉・処理できます。

## 総合サンプル

最後に、実戦的な総合スクリプトを紹介します。`awesome-dotnet` に掲載されているリポジトリをスクレイピングし、GitHub スター数トップ 10 を集計するスクリプトです。`httpx` を使って数百件のスター情報を数秒で取得し、プログレスバーも備えているので参考にしてください。

<https://github.com/techstay/study-notes/blob/main/python/thirdparty-libraries/crawler/awesome_dotnet.py>
