# MMM-AIToken

A [MagicMirror²](https://magicmirror.builders) module that displays your daily GitHub Copilot **premium request** usage, stacked per model, using the GitHub billing usage REST API. It performs read-only requests and has no third-party npm dependencies.

[![Platform](https://img.shields.io/badge/platform-MagicMirror-informational)](https://MagicMirror.builders)
[![license](https://img.shields.io/github/license/mashape/apistatus.svg)](LICENSE)

![Example](images/image-1.png)

*Illustrative render with sample data.*

## Install

In your terminal, go to your MagicMirror's Module folder:

```bash
cd ~/MagicMirror/modules
```

Clone this repository:

```bash
git clone https://github.com/mumblebaj/MMM-AIToken.git
```

No `npm install` is required. Add the module to `config/config.js`:

```js
{
  module: "MMM-AIToken",
  position: "top_right",
  header: "Copilot usage",
  config: {
    username: "your-github-login",
    token: "YOUR_GITHUB_TOKEN", // or set the GITHUB_TOKEN environment variable
    days: 14,
    interval: 3600000,
    maxWidth: 500
  }
}
```

## Configuration

| Option | Default | Description |
| --- | --- | --- |
| `username` | `""` | Your GitHub login. Required. |
| `token` | `""` | GitHub token. Falls back to the `GITHUB_TOKEN` environment variable. |
| `days` | `14` | Number of days shown (1-31). |
| `interval` | `3600000` | Refresh interval in ms (minimum 300000). |
| `header` | `"Copilot usage"` | Module header text. |
| `maxWidth` | `500` | Maximum module width in pixels. The module shrinks to fit narrower regions. |
| `barMaxHeight` | `96` | Height of the tallest bar in px. |
| `showScale` | `true` | Show the "0 – peak" scale line. |
| `modelColors` | `{}` | Pin a colour to a model, e.g. `{ "Claude Sonnet 5.5": "#c96f4a" }`. |

## Update

To update the module run the below in the module folder:

```bash
cd ~/MagicMirror/modules/MMM-AIToken

git pull
```

## Token

The module calls `GET /users/{username}/settings/billing/premium_request/usage` with `year`, `month` and `day` parameters. Create a fine-grained personal access token with the **Account permissions → Plan: Read-only** permission. Without it GitHub returns `403 Resource not accessible by personal access token`.

Prefer setting `GITHUB_TOKEN` in the environment of the MagicMirror process: a token placed in `config.js` is also sent to the browser side of MagicMirror.

## Display and polling

- One column per day, stacked by model and ordered by total usage. Today's column is outlined.
- A legend shows each model's total over the window, and the footer shows the overall total and today's total.
- Values are **premium requests**. GitHub does not expose per-user token counts through its API.
- The module makes one request per day in the window on first load. Finished days are cached, so afterwards only today is refetched on each update.
- Billing data may lag slightly behind actual usage.
