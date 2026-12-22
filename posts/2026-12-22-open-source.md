# Why I make my apps open source and use the MIT license
Pinned: true

One of my favorite things on this website is Saturn. I didn’t make Saturn.

I’m talking about the [ASCII one](../playground.html#saturn). I didn’t make the actual planet either.

I found it on [ascii.rest](https://ascii.rest/) along with a bunch of other really cool animations. The person who made it, [bas3line](https://github.com/bas3line/ascii), also put the code on GitHub, so I got to put Saturn on my website and add a little slider to mess around with the orbit speed.

If you open up [line 58](https://github.com/masalaempire/meweb/blob/e02756c5b27e96350481eb1791d7aeb57fcfa140/scenes/saturn-rise.js#L58) there’s a variable called `MOON_T`. It’s set to 140.

That’s how many seconds it takes the little moon to go around Saturn at the default speed.

Now I kinda want to change it to 2.

## This is why I like open source

Sometimes when I see something really cool on someone’s website I want to know how they did it. And sometimes I want to change one number to something completely unreasonable and see what happens.

I get to do both of those things because someone decided to share their code. It’d be kinda weird if you came to my website, saw something you liked, asked me how I did it and I went “yeah sorry you can’t see that.”

I find the idea of making proprietary apps really boring. And sort of unhuman I guess. Like if I’ve already spent the time figuring something out and it could benefit all of us, why would I go out of my way to keep you from using it just so I could make more money off it? That feels a bit greedy to me.

Take [Lyricall](../projects/lyricall.html) for example. I spent a while getting the lyrics bar to [change width](lyricall.html) depending on how long the lyrics are.

You might use it for a grand total of 30 seconds and go “bro can this thing please stop changing width?”

Fair enough lol.

You can go into [the code](https://github.com/masalaempire/Lyricall) and make it stay still. Or maybe you don’t care about the bar at all. You just want to know how to get the lyrics of whatever song is playing on your Mac so you can put them on a little display on your desk.

I’d actually really like to see that.

## Why MIT?

I want the answer to “can I use this in my own project?” to be yes, even if I never see your message.

That’s why I picked the [MIT license](https://opensource.org/license/mit) for [Lyricall](https://github.com/masalaempire/Lyricall/blob/main/LICENSE) and [OnTimely](https://github.com/masalaempire/OnTimely/blob/main/LICENSE). You can change the code, share it, put it in your own app and even sell it. If you copy the software or a substantial part of it, keep the copyright and permission notices with it.

There’s actually a copy of [bas3line’s license](../scenes/LICENSE.txt) sitting on this website for that exact reason.

And yes, technically you could take my code and put it in a proprietary app. The thing I just complained about.

I’d love it if you made yours open source too. I’m just not gonna make you.

Anyways, I don’t care what you do to my app. Learn all you want. Just credit me :)
