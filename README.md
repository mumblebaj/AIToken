# MMM-AIToken

MagicMirror² module showing daily GitHub Copilot **premium request** usage for a personal account.

It calls `GET /users/{username}/settings/billing/premium_request/usage` once per day in the window (past days are cached; only today is refetched). GitHub does not expose per-user token counts, so values are premium requests.

```js
{
  module: "MMM-AIToken",
  position: "top_right",
  header: "Copilot usage",
  config: {
    username: "your-login",
    token: "ghp_...",   // or set the GITHUB_TOKEN environment variable
    days: 14,           // 1-31
    interval: 3600000,  // ms, minimum 300000
    barMaxHeight: 96,   // px
    showScale: true,
    modelColors: {}     // e.g. { "Claude Sonnet 5.5": "#c96f4a" }
  }
}
```

The token needs the **Plan (read)** user permission (fine-grained) or a classic PAT with billing access. Check the current GitHub "Billing usage" REST docs, as the endpoint is new.
