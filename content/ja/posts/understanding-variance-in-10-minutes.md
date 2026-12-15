---
title: 10分でわかる共変性と反変性
description: "猫は動物なら、猫のリストも動物のリストとして扱えるのか？Java の猫・犬・動物商人の例から配列とジェネリックコレクションの読み書き制限を比べ、共変・反変・不変を直感的に理解します。"
date: 2023-05-07
categories: [programming]
tags: [java, type-system]
cover: https://images.unsplash.com/photo-1488972685288-c3fd157d7c7a?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

変性（variance）は、プログラミングの型システムの中でも特につまずきやすい概念です。私自身も以前は曖昧な理解のままだったので、あらためて資料を調べて整理し、あとで忘れてもすぐ思い出せるようにこの記事にまとめました。

ここでは定番の Java を例にして、わかりやすく見ていきます。

## 前提となるクラス構成

まず継承関係にある `Animal`・`Dog`・`Cat` を用意し、これらを売買するジェネリッククラス `Businessman<T>`（商人）を定義します。

```java
class Animal {
}

class Dog extends Animal {
}

class Cat extends Animal {
}

class Businessman<T> {
  public final Deque<T> inventory;

  public Businessman() {
    this.inventory = new ArrayDeque<>();
  }

  public Businessman(Collection<T> collection) {
    this.inventory = new ArrayDeque<>(collection);
  }

  public void buy(T t) {
    inventory.push(t);
  }

  public T sell() {
    return inventory.pop();
  }
}
```

これを使えば、動物商人は動物を売買でき、猫商人は猫を売買できます。ここまでは何の問題もありません。

```java
Businessman<Animal> animalBusinessman = new Businessman<>();
animalBusinessman.buy(new Animal());
Animal animal = animalBusinessman.sell();

Businessman<Cat> catBusinessman = new Businessman<>();
catBusinessman.buy(new Cat());
Cat cat = catBusinessman.sell();
```

ここで 2 つの疑問を考えてみましょう。

1. 動物を 1 匹買いたいのに近くに猫商人しかいないとき、猫商人を動物商人として扱って動物を買えるでしょうか？
2. 逆に、手元の猫を猫商人に売りたいのに動物商人しかいないとき、動物商人を猫商人として扱って猫を売れるでしょうか？

この 2 つの問いこそが、**共変性**と**反変性**の入り口です。

## 共変性と反変性

### 共変性（Covariance）

1 つ目の疑問から考えましょう。猫商人は動物を売れるでしょうか？現実には猫は動物なので、猫商人から猫を買えば立派に動物を買ったことになります。ところが Java でそのまま書くとコンパイルエラーになります。`Cat` は `Animal` を継承していますが、`Businessman<Cat>` と `Businessman<Animal>` の間には継承関係がないからです。

```java
// failed
Businessman<Animal> businessman = new Businessman<Cat>(List.of(new Cat(), new Cat()));
Animal animal = businessman.sell();
```

オブジェクト指向の**リスコフの置換原則**では、親型が求められる場所に子型を安全に代入できるべきだとされます。しかし `Businessman` はジェネリッククラスであり、`Businessman<Cat>` は `Businessman<Animal>` のサブタイプではないため、コンパイラは代入を拒否します。

これを解決するのが**共変**です。Java では `<? extends Animal>` という少し独特なワイルドカード構文を使います。`?` は未知の型を表し、`extends Animal` によって「`Animal` またはそのサブタイプのどれか」であることを示します。

これで猫商人を動物商人として扱い、動物を買えるようになります。

```java
// success
Businessman<? extends Animal> businessman = new Businessman<Cat>(List.of(new Cat(), new Cat()));
Animal animal = businessman.sell();
```

本来 `Businessman<Animal>` と `Businessman<Cat>` にサブタイプ関係はありませんが、ワイルドカード型 `Businessman<? extends Animal>` を導入することで、`Businessman<Cat>` が `Businessman<? extends Animal>` のサブタイプになります。型引数（`Cat` と `Animal`）のサブタイプ方向と一致しているため、これを**共変（covariance）**と呼びます。

2 行目にも注目すると、動物商人に動物を求めた結果、より具体的な `Cat` が返ってきており、リスコフの置換原則にも合致しています。

### 共変の制約

共変は便利ですが、制約も伴います。

動物商人として扱っているこの猫商人に対し、今度は何かを「売る（`buy` を呼ぶ）」とどうなるでしょうか。何を渡してもコンパイルエラーになります。

```java
Businessman<? extends Animal> businessman = new Businessman<Cat>(List.of(new Cat(), new Cat()));
Animal animal = businessman.sell();
// この商人は何も買い取れない
// businessman.buy(new Animal());
```

理由は明快です。この参照越しには「何らかの `Animal` サブタイプを扱う商人」としかわからないため、もし `Dog` を売ることを許してしまうと、実体が猫商人だった場合に在庫が壊れてしまいます。それを防ぐため、コンパイラは `buy()` の呼び出し自体（たとえ `Cat` を渡しても）を禁止します。

言い換えれば、共変な商人は売ることしかできない**生産者（Producer）**になります。

### 反変性（Contravariance）

次に 2 つ目の疑問です。手元の猫を売りたいとき、動物商人に買い取ってもらえるでしょうか？動物商人はあらゆる動物を買い取れるので現実には問題ありません。しかし Java でそのまま書くと、やはりコンパイルエラーになります。

```java
Cat catForSale = new Cat();
// failed
Businessman<Cat> catBusinessman = new Businessman<Animal>();
catBusinessman.buy(catForSale);
```

ここでもワイルドカードを使います。今度は逆向きの `<? super Cat>` です。「`Cat` またはそのスーパータイプ（親型）」を意味し、これで動物商人に安心して猫を売れるようになります。

```java
Cat catForSale = new Cat();
Businessman<? super Cat> catBusinessman = new Businessman<Animal>();
catBusinessman.buy(catForSale);
```

ここで `Businessman<Animal>` が `Businessman<? super Cat>` のサブタイプになりました。型引数（`Cat` と `Animal`）のサブタイプ方向と**逆向き**になっているため、これを**反変（contravariance）**と呼びます。

反変もリスコフの置換原則を満たしています。猫を買ってくれる商人が必要な場面に、より広い `Animal` を受け取れる動物商人を渡しているので、安全に `Cat` を渡せます。共変が関数の**戻り値**に現れるのに対し、反変は関数の**引数**に現れるのが対照的です。

### 反変の制約

反変にも鏡写しの制約があります。

猫商人として扱っているこの動物商人から何かを買おう（`sell` を呼ぼう）とすると、受け取れる型は `Object` だけになります。`<? super Cat>` は `Cat` のあらゆる親型（最上位は `Object`）を許すため、中身の型として保証できるのが `Object` だけになってしまうからです。

```java
Cat catForSale = new Cat();
Businessman<? super Cat> catBusinessman = new Businessman<Animal>();
catBusinessman.buy(catForSale);
// この商人から買えるのは Object だけ
Object c = catBusinessman.sell();
```

言い換えれば、反変な商人は買い取ることに特化した**消費者（Consumer）**です。ジェネリクスを使う目的は `Object` 頼みのコードを避けることなので、ここで `sell()` を使う意味はほぼありません。

### 不変性（Invariance）

デフォルトでは `Businessman<Cat>` と `Businessman<Animal>` の間にサブタイプ関係はなく、互いに代入できません。これを**不変（invariance）**と呼びます。不変であれば、動物商人は自由に動物を売買でき、猫商人も自由に猫を売買できるため安全です。

ただし柔軟性に欠ける場面では、次のように使い分けます。

- 動物を**買いたいだけ**なら、猫商人を使える代わりに買い取りを諦める（**共変**）。
- 猫を**売りたいだけ**なら、動物商人を使える代わりに型安全な販売を諦める（**反変**）。

この 3 つをまとめて**変性（variance）**と呼びます。

### 配列の共変性

ジェネリクス以外にも、Java の配列は変性を持っています。Java の配列は**共変**であり、`Dog[]` は `Animal[]` のサブタイプとみなされるため、次のコードはコンパイルを通ります。

```java
Animal[] animals = new Dog[3];
animals[0] = new Dog();
animals[1] = new Dog();
// 実行時に失敗する
animals[2] = new Cat();
```

コンパイルは通りますが、最後の行で実行時例外 `ArrayStoreException` が発生します。見かけ上は `Animal[]` でも実体は `Dog[]` なので、`Cat` を入れられないためです。

このように、ミュータブル（可変）なデータ構造に対する共変は安全ではありません。逆に、作成後に変更できないイミュータブル（不変・読み取り専用）なコレクションであれば、共変であっても完全に安全に扱えます。

### コレクションの不変性

Java 標準ライブラリのジェネリックコレクションは不変（invariant）なので、次はコンパイルエラーになります。

```java
// failed
List<Animal> animals = new ArrayList<Cat>();
```

### コレクションの共変

コレクションで共変を使う場合も `extends` を指定します。生産者として要素を読み取ることはできますが、追加・変更はできない**実質的な読み取り専用リスト**になります。

```java
List<? extends Animal> animals = List.of(new Cat(), new Cat());
Animal animal1 = animals.get(0);
// コンパイルエラー：読み取り専用
// animals.add(new Cat());
```

なお、ここでいう「読み取り専用」は型パラメータ `T` を受け取るメソッドに限られます。型パラメータを使わない `clear()` のようなメソッドは呼び出せます。

### コレクションの反変

逆に反変なリストは消費者として振る舞い、書き込みはできるものの、読み取り時は `Object` しか得られません。

```java
List<? super Cat> cats = new ArrayList<Animal>();
cats.add(new Cat());
cats.add(new Cat());
Object o = cats.get(0);
```

これを簡潔にまとめたのが有名な **PECS 原則**（Producer-Extends, Consumer-Super）です。生産者には `extends`、消費者には `super` を使います。

Java 標準ライブラリの中でも PECS 原則を美しく体現しているのが `java.util.Collections.copy` です。

```java
    public static <T> void copy(List<? super T> dest, List<? extends T> src) {
        int srcSize = src.size();
        if (srcSize > dest.size())
            throw new IndexOutOfBoundsException("Source does not fit in dest");

        if (srcSize < COPY_THRESHOLD ||
            (src instanceof RandomAccess && dest instanceof RandomAccess)) {
            for (int i=0; i<srcSize; i++)
                dest.set(i, src.get(i));
        } else {
            ListIterator<? super T> di=dest.listIterator();
            ListIterator<? extends T> si=src.listIterator();
            for (int i=0; i<srcSize; i++) {
                di.next();
                di.set(si.next());
            }
        }
    }
```

コピー元 `src` が生産者（`? extends T`）、コピー先 `dest` が消費者（`? super T`）になっているおかげで、`List<Cat>` を `List<Animal>` や `List<Object>` へ柔軟にコピーできます。

## まとめ

少しフォーマルにまとめると次のようになります。

> `A` が `B` のサブタイプであることを `A <= B`、型引数 `U` を持つジェネリック型を `T<U>` と表記します。
>
> - `A <= B` のとき `T<A> <= T<B>` が成り立つなら**共変**
> - `A <= B` のとき `T<A> >= T<B>` が成り立つなら**反変**
> - どちらも成り立たないなら**不変**

Java では共変を `<? extends T>`（上限境界ワイルドカード：`T` またはそのサブタイプ）、反変を `<? super T>`（下限境界ワイルドカード：`T` またはそのスーパータイプ）で表現します。

一般的に、共変は関数の戻り値の位置に現れてより具体的な型を返せるようにし、反変は引数の位置に現れてより広い型を受け取れるようにします。

以上が Java における変性の基本です。いずれ他の言語におけるジェネリクスと変性の設計についてもまとめてみたいと思います。
