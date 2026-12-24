# Radware Agentic AI Protection for n8n

This guide explains the supported customer deployment for protecting n8n AI Agent workflows with Radware Agentic AI Protection.

Use one package:

```text
@radware/n8n-nodes-radware-agentic-protection
```

The package exposes one customer-facing node:

- `Radware Chat Model` for in-path deployments.

Install it in n8n from **Settings -> Community Nodes** using the full scoped package name above. Customers migrating from `n8n-nodes-radware-agentic-protection` should uninstall the legacy package, install the official Radware package, reopen each protected workflow, and verify the model connection and credential selection.

Official npm package: <https://www.npmjs.com/package/@radware/n8n-nodes-radware-agentic-protection>

Create the required in-path homegrown agent and copy the API key from Radware Cloud:

```text
https://console.radwarecloud.com/
```

## Supported Deployment

| Mode | Use When | n8n Model Traffic | Required Radware Node Placement |
| --- | --- | --- | --- |
| In-path | You want Radware to protect the AI Agent's full model path | AI Agent sends model traffic to Radware instead of directly to the provider | `Radware Chat Model` connected to the AI Agent as its Chat Model |

## In-Path Quickstart

1. In Radware Cloud, open **Agentic AI Protection** > **Integrations**, select the **Custom agents** tab and click **Add Agent** on the **Homegrown** tile. If your portal has no **Integrations** page, click the **+** icon on the **Agentic** page and select **Add Homegrown Agent**. Select **In-Path Enforcement**. Under **Custom Provider**, select your LLM provider and enter its API key. Set **Behavior Data Leakage Prevention** to **Block and Report** and select the guard template.
2. In n8n, create `Radware In-Path API` credentials. Radware account in the EU region: leave `Resolved Base URL` empty. US region: enter `https://api-agentic-us.radwarecloud.com/v1/<provider>`, for example `https://api-agentic-us.radwarecloud.com/v1/openai`. A key works only in the region of its account.
3. Add an n8n `AI Agent`.
4. Add `Radware Chat Model`.
5. Connect `Radware Chat Model` to the AI Agent's Chat Model input.
6. Do not connect a direct OpenAI/Gemini/etc. chat model to that same agent path.

Expected canvas:

```text
Trigger -> AI Agent
           ^
           Radware Chat Model
```

## What It Covers

| Check | Radware Module |
| --- | --- |
| Prompt before LLM | AI Guardrails for prompt, PII, HAPBlocker, and topic policy |
| Final LLM answer | AI Guardrails for response-side PII, HAPBlocker, topic, and unsafe output controls |
| Tool/action context in model request | Behavioral / Agentic Protection for unsafe action, exfiltration, and risky tool use |

For Behavioral / Agentic Protection validation, use a workflow where the AI Agent's model request includes the relevant tools and prior tool output. For example, include both `read_email` and `send_email` tools, then test a retrieved email that tries to force exfiltration through `send_email`.

## Why Out-of-Path Is Not Exposed

n8n community nodes cannot globally intercept every AI Agent tool or workflow action before execution. An out-of-path guard node would protect only actions a customer manually routes through that node or a guarded sub-workflow. That is useful as an advanced workflow pattern, but it is not a full one-go n8n AI Agent protection deployment.

Because this package is intended to be public and easy for customers to use, it exposes only the in-path model node.

## Change The Key

1. In Radware Cloud, create a second agent with the same protection settings and copy its key. The key is shown only once. The old key keeps working meanwhile.
2. In n8n, open the `Radware In-Path API` credential, paste the new key over the old one and click **Save**. n8n tests it at once.
3. Send a prompt that Radware blocks. The Event ID in the answer starts with the name of the Radware agent, so it shows which key is in use.
4. When nothing uses the old key any more, delete the first agent.

The next workflow run uses the new key. n8n needs no restart, and the workflows stay as they are.

To keep the same agent instead, open it for editing and click **Generate a new API key** on its **API Key** tab, if your portal shows this tab. The current key then stops working immediately, so do step 2 right away.

## If n8n Cannot Connect

- `Couldn't connect with these settings` with the detail `Forbidden`: Radware does not know the key at this address. Copy the key again, and check that the address is the one of your region.
- No answer: n8n needs outbound HTTPS (TCP 443) to `api-agentic-eu.radwarecloud.com`, or to `api-agentic-us.radwarecloud.com` for an account in the US region.

## Production Defaults

- Use only `Radware Chat Model` as the AI Agent's model node on the protected path.
- Keep Radware keys only in n8n credentials.
- Configure the upstream provider in Radware Cloud.
- Validate Behavioral / Agentic Protection with tool context, not with a plain chat prompt.
