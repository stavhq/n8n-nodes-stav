# @stav-ai/n8n-nodes-stav

An n8n community node for [Stav](https://stav.ai), the EU-sovereign AI gateway.

Use **Stav Chat Model** wherever n8n takes a chat model: the AI Agent, Basic LLM Chain, Question and Answer Chain, Summarization Chain and the rest. Every request goes through your Stav workspace, so its policy decides where the request may run (EU, EEA or one country), the minimum sovereignty level, zero data retention and no training. A model outside the policy is never called.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/n8n-community-license/) workflow automation platform.

- [Installation](#installation)
- [Credentials](#credentials)
- [Nodes](#nodes)
- [Example workflow](#example-workflow)
- [Compatibility](#compatibility)
- [Resources](#resources)
- [Version history](#version-history)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation and install `@stav-ai/n8n-nodes-stav`.

## Credentials

You need a Stav workspace and an API key.

1. Sign up at [stav.ai](https://stav.ai) and open the portal.
2. Set where your requests may run under **Govern → Key policies** (optional, but do it before you choose models).
3. Create an API key under **Connect → API Keys**. A key scoped to `inference:chat` is enough. A spend cap on the key is a good idea.
4. In n8n, create a **Stav API** credential and paste the key. Leave **Base URL** as `https://api.stav.ai/v1` unless you send requests through a proxy of your own.

n8n tests the credential by listing models.

## Nodes

### Stav Chat Model

A chat model sub-node. Connect it to the **Chat Model** input of an AI Agent or a chain.

| Setting | What it does |
|---|---|
| Model | The model, or a Router (`@workspace/router`), that answers. **From List** shows only the text models your workspace policy allows, and you can search it; **ID** takes any id. `auto` (the default) uses your workspace's default Router. |
| Sampling Temperature, Top P, Frequency Penalty, Presence Penalty | Passed to the model as usual. |
| Maximum Number of Tokens | `-1` leaves it to the model. |
| Reasoning Effort | For models that reason. "Model Default" sends nothing. |
| Response Format | Text or JSON mode. In JSON mode the prompt must contain the word "json". |
| X-Stav-Tags | Name=value pairs, such as `tier=free, feature=summarise`, for a Decision Router that sorts traffic on them. Any caller can send any value, so never use them as a control. |
| Timeout, Max Retries | How long to wait and how often to try again. |

Tool calling works, so the AI Agent can use n8n tools.

## Example workflow

1. Add a **When chat message received** trigger.
2. Add an **AI Agent** and connect the trigger to it.
3. Connect a **Stav Chat Model** to the agent's **Chat Model** input. Choose the Stav API credential and a model.
4. Optionally connect tools, such as **Calculator** or **HTTP Request Tool**, and a **Simple Memory**.
5. Open the chat and ask something. The Stav portal's **Monitor → Request Log** shows where each request ran and why.

## Compatibility

Built with `@n8n/ai-node-sdk`. Requires an n8n version that loads AI nodes built on that SDK.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [Stav documentation](https://stav.ai/docs)
- [Stav API reference](https://stav.ai/docs/api)

## Version history

See [CHANGELOG.md](CHANGELOG.md).
