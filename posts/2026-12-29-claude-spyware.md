# How much does a chatbot need to know about my computer?

Over the past few days there's been a controversy about an encrypted component called Umber Finch in Claude Desktop. A developer looking through the app found that it could check a surprisingly large amount of information about the computer it was running on.

Now I understand why an AI company would want to prevent people from creating a whole bunch of fake accounts and selling access to them. What I don't quite understand is why I'd have to find out about an experiment like this by reading someone else's reverse engineering report.

## What was actually found?

[LiteLoaderCC's investigation](https://github.com/LiteLoaderCC/claude-risk-control-report/blob/main/README.en.md) looked at the component in versions of Claude Desktop for Windows and macOS. In an offline test of the Windows component, the researchers extracted a report with 136 fields. The code could request things like machine identifiers, system security settings, details about the environment it was running in and even short-window counts of mouse and keyboard activity.

The last part is important to be precise about. Counting keyboard events is not the same thing as recording which keys you pressed. And the fact that a piece of code is capable of collecting something does not necessarily mean the company collected it from everyone. The researchers themselves make that distinction.

In its [December 29 explanation](https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude), Anthropic said the experiment ran from December 15 to 27 on fewer than 10% of personal-plan desktop accounts. It excluded the Team and Enterprise plans, API accounts and Claude Code in the terminal.

The company acknowledged that it collected information about hardware, device identification, network and security settings, among other things. Anthropic says the test did not read the contents of chats, documents or typed text. It also acknowledges that the code was broader than necessary and could have allowed access to additional data.

Anthropic has since disabled the experiment, issued a desktop update without the component and said it is deleting the data (subject to legal retention requirements). Similar tests in the mobile apps were also disabled.

## The part that bothers me

Let's say I install a chatbot on my computer instead of using the website.

I expect the app to know what I type into it. If I ask it to read a file I obviously expect it to be able to read that file.

But say I'm using a VPN. Or I have a particular security app installed. I didn't ask the chatbot to do anything with those things.

Even if the information is only used for fraud detection, I think there's quite a big difference between telling a person what you're going to look at and quietly looking at it in the background.

And this isn't just about Claude. I would have the same problem if a different AI app did this. As these apps become more involved in the actual operating system, the amount of trust we're giving the developers is getting quite ridiculous. The ability to access something doesn't automatically mean you should access it.

I don't think calling every bit of telemetry spyware is particularly useful either. Crash reporting can be very useful. Detecting an account farm is a legitimate goal. But I'd like to know what data is being collected, why it's necessary and whether I have a choice. Especially if the app is inspecting a device that I own.

This is also one of the reasons [I like open source software](open-source.html). Open source doesn't guarantee that an app respects your privacy, but at least you have the opportunity to look at what it's doing.

I think the problem here is less about whether the word spyware is technically correct and more about whether we should be finding things like this in the first place through reverse engineering.

I'd much rather read about a privacy-sensitive feature in the release notes than in a GitHub investigation.
