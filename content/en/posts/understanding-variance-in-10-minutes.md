---
title: Understanding Covariance and Contravariance in 10 Minutes
description: "Can a list of cats stand in for a list of animals? Use Java arrays and generic collections to explore covariance, contravariance and invariance."
date: 2023-05-07
categories: [programming]
tags: [java, type-system]
cover: https://images.unsplash.com/photo-1488972685288-c3fd157d7c7a?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

Variance is one of those type-system concepts that is notoriously easy to mix up. I used to have only a hazy grasp of it myself, so I dug through a bunch of references to really nail it down—and wrote this post so I can refresh my memory quickly if I ever forget.

We'll use classic Java as our main language to walk through the ideas.

## The Setup

Let's start with a simple class hierarchy: `Animal`, with two subclasses `Dog` and `Cat`, plus a generic `Businessman<T>` class that buys and sells them.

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

With this in place, an animal merchant buys and sells animals, and a cat merchant buys and sells cats—everything works smoothly.

```java
Businessman<Animal> animalBusinessman = new Businessman<>();
animalBusinessman.buy(new Animal());
Animal animal = animalBusinessman.sell();

Businessman<Cat> catBusinessman = new Businessman<>();
catBusinessman.buy(new Cat());
Cat cat = catBusinessman.sell();
```

Now consider two everyday questions:

1. If we want to buy an animal, and there's only a cat merchant nearby, can we treat the cat merchant as an animal merchant and buy from them?
2. Conversely, if we have a cat to sell to a cat merchant, but only an animal merchant is around, can we treat the animal merchant as a cat merchant and sell our cat to them?

Those two questions lead straight into **covariance** and **contravariance**.

## Covariance and Contravariance

### Covariance

First question: can a cat merchant sell us an animal? In real life, sure—cats are animals, so buying a cat from a cat merchant gives us an animal. Yet if we write this directly in Java, the compiler rejects it. Why? Because Java's compiler is strict: even though `Cat` extends `Animal`, `Businessman<Cat>` does **not** extend `Businessman<Animal>`.

```java
// failed
Businessman<Animal> businessman = new Businessman<Cat>(List.of(new Cat(), new Cat()));
Animal animal = businessman.sell();
```

You've probably heard of the *Liskov Substitution Principle* in object-oriented programming: wherever a supertype is expected, you should be able to substitute a subtype. Here, `Businessman` is a generic class, and `Businessman<Cat>` is not a subtype of `Businessman<Animal>`, so direct assignment fails.

To make this work, we use **covariance**. In Java, that means writing `<? extends Animal>`. The wildcard `?` represents an unknown type, and `extends Animal` tells the compiler that this unknown type is either `Animal` itself or some subtype of `Animal`.

Now we can treat a cat merchant as an animal merchant and buy an animal from them:

```java
// success
Businessman<? extends Animal> businessman = new Businessman<Cat>(List.of(new Cat(), new Cat()));
Animal animal = businessman.sell();
```

Normally, `Businessman<Animal>` and `Businessman<Cat>` have no subtype relationship at all. By introducing the wildcard type `Businessman<? extends Animal>`, `Businessman<Cat>` becomes a subtype of `Businessman<? extends Animal>`—preserving the same subtype direction as their type arguments (`Cat` and `Animal`). That is **covariance**.

Look at the second line too: we asked an animal merchant for an `Animal` and received a more specific subtype (`Cat`), which completely satisfies the Liskov Substitution Principle.

### Limits of Covariance

Covariance is convenient, but it comes with a trade-off.

Suppose we now try to *sell* something to this cat merchant disguised as an animal merchant. No matter what we try to pass to `buy()`, the compiler refuses it:

```java
Businessman<? extends Animal> businessman = new Businessman<Cat>(List.of(new Cat(), new Cat()));
Animal animal = businessman.sell();
// This merchant cannot buy anything
// businessman.buy(new Animal());
```

Why? Because while a cat merchant can safely sell any of their cats as an `Animal`, they have lost the ability to buy anything through this reference. To the caller, they look like a merchant of some subtype of `Animal`—maybe `Cat`, maybe `Dog`. If the caller were allowed to sell them a `Dog`, a cat merchant's inventory would be corrupted. To prevent that, the compiler forbids calling `buy()` altogether, even with a `Cat`.

In other words, this covariant merchant can only sell—they act strictly as a **producer**.

### Contravariance

Now let's tackle the second question: we have a cat to sell, and we only have an animal merchant. In real life, an animal merchant buys all kinds of animals, including cats, so this should work. Again, writing it naively in Java fails to compile:

```java
Cat catForSale = new Cat();
// failed
Businessman<Cat> catBusinessman = new Businessman<Animal>();
catBusinessman.buy(catForSale);
```

As before, the compiler treats `Businessman<Cat>` and `Businessman<Animal>` as unrelated types. The fix is the opposite wildcard: `<? super Cat>`, meaning any type that is `Cat` or a supertype of `Cat`. With that, the animal merchant can happily buy our cat:

```java
Cat catForSale = new Cat();
Businessman<? super Cat> catBusinessman = new Businessman<Animal>();
catBusinessman.buy(catForSale);
```

Notice what just happened: `Businessman<Animal>` is now a subtype of `Businessman<? super Cat>`, which **reverses** the subtype direction of their type arguments (`Cat` and `Animal`). That is **contravariance**.

Contravariance also respects the Liskov Substitution Principle: we need a merchant willing to buy a `Cat`, and an animal merchant accepts the broader type `Animal`, so handing them a `Cat` is completely safe. Notice the symmetry with covariance: covariance applies to **return values**, while contravariance applies to **method parameters**.

### Limits of Contravariance

Contravariance has its own mirror-image restriction.

What happens if we try to *buy* from this animal merchant disguised as a cat merchant? The only type the compiler can guarantee is `Object`. Because `<? super Cat>` could match any supertype of `Cat` all the way up to `Object`, we can only be sure we'll get back some "thing," not necessarily a `Cat` or even an `Animal`:

```java
Cat catForSale = new Cat();
Businessman<? super Cat> catBusinessman = new Businessman<Animal>();
catBusinessman.buy(catForSale);
// This merchant can only sell an Object
Object c = catBusinessman.sell();
```

In other words, this contravariant merchant acts strictly as a **consumer**. Technically you can still call `sell()`, but getting back an `Object` defeats the whole point of generics—and we only needed them to buy cats anyway.

### Invariance

By default, `Businessman<Cat>` and `Businessman<Animal>` cannot be substituted for one another; they have no subtype relationship. This is called **invariance**. Invariance is safe because a `Businessman<Animal>` can freely buy and sell any `Animal`, and a `Businessman<Cat>` can freely buy and sell any `Cat`.

When invariance is too rigid:

- If you only need to **buy** animals, you can go to a cat merchant, at the cost of not being able to sell to them—that's **covariance**.
- If you only need to **sell** cats, you can go to an animal merchant, at the cost of not being able to meaningfully buy from them—that's **contravariance**.

Together, these three behaviors make up **variance**.

### Covariant Arrays

Beyond generics, Java also applies variance elsewhere—most notably to arrays. Java arrays are covariant, meaning `Dog[]` is a subtype of `Animal[]`, so the following compiles without error:

```java
Animal[] animals = new Dog[3];
animals[0] = new Dog();
animals[1] = new Dog();
// failed at runtime
animals[2] = new Cat();
```

It compiles, but throws `ArrayStoreException` at runtime on the last line. Through the `Animal[]` reference, adding any `Animal` looks legal, yet the underlying array is actually a `Dog[]` and cannot hold a `Cat`.

Array covariance is therefore unsafe for mutable structures. This connects directly to **mutability** versus **immutability**: a mutable collection allows elements to be added or modified after creation, whereas an immutable collection is read-only. In languages that distinguish mutable and immutable collections, covariance is completely safe on immutable ones.

### Invariant Collections

How do Java's standard collections handle variance? Unsurprisingly, generic collections are **invariant**, so this won't compile:

```java
// failed
List<Animal> animals = new ArrayList<Cat>();
```

### Covariant Collections

To use covariance with a `List`, we again use `extends`. Now a list of cats can be treated safely as a list of animals. Because it acts as a producer, we can read elements from it, but we cannot add elements—making it **effectively read-only** for generic operations:

```java
List<? extends Animal> animals = List.of(new Cat(), new Cat());
Animal animal1 = animals.get(0);
// Compile error: read-only for T
// animals.add(new Cat());
```

Note that "read-only" only restricts methods that take the generic type parameter—you can still call `clear()`, since it doesn't involve `T`.

### Contravariant Collections

Conversely, a contravariant `List` acts as a consumer: you can write `Cat` values into it, while reading only yields `Object`:

```java
List<? super Cat> cats = new ArrayList<Animal>();
cats.add(new Cat());
cats.add(new Cat());
Object o = cats.get(0);
```

This is famously summed up as the **PECS** rule—**Producer `extends`, Consumer `super`**.

A textbook example in the Java standard library is `java.util.Collections.copy()`:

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

Because `src` is a producer (`? extends T`) and `dest` is a consumer (`? super T`), you can flexibly copy a `List<Cat>` into a `List<Animal>` or even a `List<Object>`.

## Summary

To state it a bit more formally:

> Let `A <= B` denote that `A` is a subtype of `B`, and let `T<U>` be a generic type parameterized by `U`.
>
> - If `A <= B` implies `T<A> <= T<B>`, then `T` is **covariant**.
> - If `A <= B` implies `T<A> >= T<B>`, then `T` is **contravariant**.
> - If neither holds, then `T` is **invariant**.

In Java, covariance is written `<? extends T>` (an **upper-bounded** wildcard accepting `T` or any subtype of `T`), and contravariance is written `<? super T>` (a **lower-bounded** wildcard accepting `T` or any supertype of `T`).

As a rule of thumb, covariant types appear in return positions (allowing more specific results), while contravariant types appear in parameter positions (accepting broader inputs).

That wraps up the basics of variance in Java. In a future post, I plan to look at how other languages handle generics and variance too—there are plenty of interesting designs out there.
