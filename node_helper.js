const NodeHelper = require("node_helper");
const https = require("https");

const API_HOST = "api.github.com";
const MAX_BYTES = 2 * 1024 * 1024;
const USERNAME_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;

module.exports = NodeHelper.create({
	dayCache: new Map(),

	socketNotificationReceived(notification, payload = {}) {
		if (notification !== "AITOKEN_START") return;
		const config = this.normalize(payload);
		if (!config) {
			this.sendSocketNotification("AITOKEN_ERROR", "Invalid or missing username/token");
			return;
		}
		const run = () => this.collect(config);
		run();
		if (!this.timer) this.timer = setInterval(run, config.interval);
	},

	normalize(payload) {
		const token = payload.token || process.env.GITHUB_TOKEN;
		if (!token || !USERNAME_RE.test(payload.username || "")) return null;
		return {
			username: payload.username,
			token,
			days: Math.min(Math.max(parseInt(payload.days, 10) || 14, 1), 31),
			interval: Math.max(parseInt(payload.interval, 10) || 3600000, 300000)
		};
	},

	async collect(config) {
		const dates = [];
		const now = new Date();
		for (let i = config.days - 1; i >= 0; i--) {
			dates.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i)));
		}
		const today = this.key(dates[dates.length - 1]);
		try {
			const days = [];
			for (const date of dates) {
				const key = this.key(date);
				let entry = this.dayCache.get(key);
				// Past days are final; only today is refetched.
				if (!entry || key === today) {
					entry = await this.fetchDay(config, date);
					this.dayCache.set(key, entry);
				}
				days.push({ date: key, ...entry });
			}
			this.sendSocketNotification("AITOKEN_DATA", { updated: new Date().toISOString(), days });
		} catch (error) {
			this.sendSocketNotification("AITOKEN_ERROR", error.message);
		}
	},

	key(date) {
		return date.toISOString().slice(0, 10);
	},

	async fetchDay(config, date) {
		const query = `year=${date.getUTCFullYear()}&month=${date.getUTCMonth() + 1}&day=${date.getUTCDate()}`;
		const path = `/users/${encodeURIComponent(config.username)}/settings/billing/premium_request/usage?${query}`;
		const body = await this.request(path, config.token);
		const models = {};
		let total = 0;
		for (const item of body.usageItems || []) {
			if (item.product && item.product.toLowerCase() !== "copilot") continue;
			const quantity = Number(item.grossQuantity) || 0;
			models[item.model || item.sku || "unknown"] = (models[item.model || item.sku || "unknown"] || 0) + quantity;
			total += quantity;
		}
		return { total, models };
	},

	request(path, token) {
		return new Promise((resolve, reject) => {
			const req = https.get({
				host: API_HOST,
				path,
				timeout: 10000,
				headers: {
					Authorization: `Bearer ${token}`,
					Accept: "application/vnd.github+json",
					"X-GitHub-Api-Version": "2022-11-28",
					"User-Agent": "MMM-AIToken"
				}
			}, response => {
				let raw = "";
				response.setEncoding("utf8");
				response.on("data", chunk => {
					raw += chunk;
					if (raw.length > MAX_BYTES) {
						reject(new Error("Response too large"));
						response.destroy();
					}
				});
				response.on("end", () => {
					if (response.statusCode !== 200) {
						return reject(new Error(`GitHub API returned ${response.statusCode}`));
					}
					try {
						resolve(JSON.parse(raw));
					} catch (error) {
						reject(new Error("Invalid JSON from GitHub"));
					}
				});
				response.on("error", reject);
			});
			req.on("timeout", () => req.destroy(new Error("Request timed out")));
			req.on("error", reject);
		});
	}
});
