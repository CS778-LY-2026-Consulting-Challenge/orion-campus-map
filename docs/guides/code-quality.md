# Why we work this way

Background for [From Goal to Done](from-goal-to-done.md): make the agent pass checks, keep changes small and review them.

| Practice | Where it applies | Source |
|---|---|---|
| Give the agent a check | Step 6, **Done when** | [Anthropic](https://code.claude.com/docs/en/best-practices) |
| Enforce rules with tools | Step 5 sets up the first checks. A rule that must always hold becomes a tool check. | [Anthropic](https://code.claude.com/docs/en/best-practices), [OpenAI](https://openai.com/index/harness-engineering/) |
| Keep instructions short | `AGENTS.md` or `CLAUDE.md` points to documents instead of repeating them | [Anthropic](https://code.claude.com/docs/en/best-practices), [OpenAI](https://openai.com/index/harness-engineering/) |
| Work in small batches | Steps 6 and 7 | [DORA](https://cloud.google.com/blog/products/ai-machine-learning/introducing-doras-inaugural-ai-capabilities-model), [Google](https://google.github.io/eng-practices/review/developer/small-cls.html) |
| Review with fresh eyes | Step 7 | [Anthropic](https://code.claude.com/docs/en/best-practices) |
| Validate at boundaries | `AGENTS.md`, **Code style** | [OpenAI](https://openai.com/index/harness-engineering/), [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) |
| Clean up regularly | **When something else happens** | [OpenAI](https://openai.com/index/harness-engineering/) |

A reviewer asked to find problems tends to find some. Fixing every finding can add needless layers and tests for impossible cases. That is why step 7 separates fixes from optional findings.

These practices come from published guidance. We have found no study that ranks them.
