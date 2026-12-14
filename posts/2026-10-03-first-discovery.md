# What’s there before the first person jumps in?

I was thinking about Elite Dangerous. How on earth do you store an entire galaxy on a server?

And then I had a slightly different question. If I jump into a system that absolutely nobody has been to before, when did the planets in that system get there?

The thing that made procedural generation click for me was the Library of Babel. You can give someone the address of a page, they can go to that address, and somehow they get the same thing you read.

Say I make a really stupid little universe where the last digit of the system number is how many planets it has.

```System addresses and their planets
  1023    o o o
  1021    o
  1025    o o o o o
```

I can tell you what’s in system 8374 without ever having made system 8374. You can also go there tomorrow and get the same four planets.

Now say I want to put my name on one of them for discovering it first. Where does that information go?

Obviously my last-digit thing is a horrible galaxy generator lol. I just find it really cool that in this example, the one thing I actually have to save is the fact that I went there.
