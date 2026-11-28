# MMM-CopilotUsage

A [MagicMirror²](https://magicmirror.builders) module that displays your GitHub Copilot premium request usage.

## Installation

Copy this folder into `MagicMirror/modules/` (Node 18+ required).

## Configuration

```js
{
	module: "MMM-CopilotUsage",
	position: "top_right",
	config: {
		username: "your-github-username",
		token: "ghp_...", // token with "Plan" user permission (read)
		monthlyAllowance: 300,
		updateInterval: 15 * 60 * 1000
	}
}
```

Data comes from `GET /users/{username}/settings/billing/premium_request/usage`.
