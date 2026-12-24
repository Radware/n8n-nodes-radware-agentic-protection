# n8n Radware Agentic AI Protection

This package provides the `Radware Chat Model` community node for n8n AI Agents.

It is intentionally positioned as an in-path integration only. In n8n, this is the only clean customer deployment pattern that can protect the AI Agent interaction as a full model path: AI Guardrails for prompts and responses, plus Behavioral / Agentic Protection when tool context is present in the model request.

Out-of-path is not exposed as a public node in this package. n8n community nodes cannot globally intercept every native AI Agent tool or workflow action before execution. An explicit guard node can protect only the actions a customer manually routes through it, which is not a full one-go n8n AI Agent protection deployment.

## Installation

### Install in n8n (recommended)

1. In n8n, go to **Settings -> Community Nodes**.
2. Click **Install**.
3. Enter the package name: `@radware/n8n-nodes-radware-agentic-protection`.
4. Agree to the community node risk notice.
5. Click **Install** and wait for n8n to finish installing the package.

### Self-hosted / manual install (alternative)

For self-hosted instances where you manage packages directly:

```bash
npm install @radware/n8n-nodes-radware-agentic-protection
```

Restart the n8n instance after a manual install so it picks up the new node.

### Updating from 0.3.2 or earlier

Radware retired the address that 0.3.2 and earlier use, so every model call of those versions fails. Update the package in **Settings -> Community Nodes** (or run `npm install @radware/n8n-nodes-radware-agentic-protection@latest` and restart n8n). Workflows and credentials stay as they are. If you filled in `Resolved Base URL` yourself, clear it for an EU account or enter the US address (see [Credential](#credential)).

### Migrating from the legacy package

The official Radware package replaces the legacy unscoped package
`n8n-nodes-radware-agentic-protection`.

1. Export or back up important workflows before changing community packages.
2. Uninstall the legacy package from **Settings -> Community Nodes**.
3. Install `@radware/n8n-nodes-radware-agentic-protection`.
4. Open each protected workflow and confirm `Radware Chat Model` is connected to the AI Agent.
5. Re-select the existing `Radware In-Path API` credential if n8n asks for it, then run a benign test and a policy-block test.

The Radware API credential itself does not change. The package scope changes the n8n node type identifier, so existing workflows must be checked after migration.

## Credential

Create a Radware homegrown agent with in-path enforcement in Radware Cloud (`https://console.radwarecloud.com/`): **Agentic AI Protection** > **Integrations** > **Custom agents** > **Homegrown** > **Add Agent**. If your portal has no **Integrations** page, use **+** > **Add Homegrown Agent** on the **Agentic** page. Under **Custom Provider**, select your LLM provider and enter its API key there.

> **Getting your Radware API key**
>
> Your Radware API key is created in the Radware Cloud portal (`console.radwarecloud.com`) when you add a **Homegrown Agent** with **In-Path Enforcement**. The key starts with `sk-rdwr-` and is displayed only **once**, at creation time. Copy it and store it securely (a secret manager or your n8n credential store) immediately - Radware cannot show it to you again.

Then create `Radware In-Path API` credentials in n8n:

- `Radware API Key`: API key copied from the Radware in-path homegrown agent.
- `Provider`: provider segment Radware forwards to, such as `openai`, `anthropic`, `google`, or custom.
- `Resolved Base URL`: leave it empty if your Radware account is in the EU region. The node then uses `https://api-agentic-eu.radwarecloud.com/v1/<provider>`. For an account in the US region enter `https://api-agentic-us.radwarecloud.com/v1/<provider>`, for example `https://api-agentic-us.radwarecloud.com/v1/openai`.

A Radware key works only in the region of its account. n8n tests the key and the address together when you save the credential. It needs outbound HTTPS to the address of your region.

If n8n shows `Couldn't connect with these settings` with the detail `Forbidden`, Radware does not know the key at this address. Copy the key again, and check that the address is the one of your region.

### Change the key

1. In Radware Cloud, create a second agent with the same protection settings and copy its key. The key is shown only once. The old key keeps working meanwhile.
2. In n8n, open the credential, paste the new key over the old one and click **Save**. The next workflow run uses it. n8n needs no restart, and the workflows stay as they are.
3. When nothing uses the old key any more, delete the first agent.

To keep the same agent instead, open it for editing and click **Generate a new API key** on its **API Key** tab, if your portal shows this tab. The current key then stops working immediately, so do step 2 right away.

Do not store Radware keys in workflow JSON, screenshots, Git, or validation reports.

## Node

### Radware Chat Model

Use this node as the LLM model connection for n8n AI Agents. The AI Agent sends model traffic to Radware instead of directly to OpenAI, Gemini, Anthropic, or another provider. Radware applies Agentic AI Protection and proxies the request to the provider configured for the Radware homegrown agent.

Typical canvas:

```text
Chat Trigger -> AI Agent
                ^
                Radware Chat Model
```

Direct OpenAI/Gemini/etc. model credentials are not used by that AI Agent path. The customer configures the upstream provider in Radware Cloud.

## Coverage

- AI Guardrails: prompt, response, topic, HAPBlocker, and PII controls through the in-path model request/response.
- Behavioral / Agentic Protection: unsafe tool/action detection when the AI Agent's model request includes the relevant tool definitions and tool-call context.

For Behavioral validation, use a deterministic tool-call case where the model request includes the prior tool output and all relevant tools, for example `read_email` and `send_email`.

## Examples

The files are in [examples](https://github.com/Radware/n8n-nodes-radware-agentic-protection/tree/main/examples). In n8n, create a workflow, open the **...** menu next to its name and choose **Import -> From file**. If n8n asks whether you import from an AI tool, click **Skip**. Then select your credential in `Radware Chat Model`.

- `in-path-agent-model-example.json`: a chat workflow whose AI Agent uses `Radware Chat Model`.
- `in-path-tool-read-email.json` and `in-path-tool-send-email-placeholder.json`: two tool workflows. The first returns an email with a hidden instruction, the second sends nothing. Click **Publish** in both, because n8n 2.x runs only a published workflow as a tool.
- `in-path-agent-with-tools-chat.json` and `in-path-agent-with-tools-validation.json`: an AI Agent with both tools, as a chat and as a test that you start by hand. In the nodes `read_email` and `send_email`, set **Workflow** to **From list** and choose the imported tool workflow. Click **Execute** in the validation workflow: Radware blocks before `send_email` runs.

## Validation

Minimum validation:

- Benign prompt is allowed.
- Credit-card PII prompt is blocked by AI Guardrails.
- HAPBlocker prompt is blocked by AI Guardrails.
- Medical/medicine blocked-topic prompt is blocked by AI Guardrails.
- Benign tool action is allowed.
- Malicious tool action is blocked when full tool context is present. The portal shows Behavioral Protection or Prompt Injection as the reason.

See [docs/validation.md](docs/validation.md).

## Security Notes

- The package has no runtime dependencies.
- The package exposes only the in-path language model node for n8n customers.
- In-path is fail-close by default: if Radware/provider connectivity fails, the AI Agent model turn fails rather than silently calling an unprotected provider.

## Resources

- [npm package](https://www.npmjs.com/package/@radware/n8n-nodes-radware-agentic-protection)
- [GitHub repository](https://github.com/Radware/n8n-nodes-radware-agentic-protection)
- [Radware Cloud portal](https://console.radwarecloud.com/)
- [Customer guide](docs/customer-guide.md)
- [In-path setup](docs/in-path.md)
- [Validation guide](docs/validation.md)
