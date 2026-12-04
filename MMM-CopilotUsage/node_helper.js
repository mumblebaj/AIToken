const NodeHelper = require("node_helper");

module.exports = NodeHelper.create({
	start () {
		this.config = null;
	},

	socketNotificationReceived (notification, payload) {
		if (notification === "COPILOT_CONFIG") {
			this.config = payload;
			this.fetchUsage();
		} else if (notification === "COPILOT_FETCH" && this.config) {
			this.fetchUsage();
		}
	},

	async fetchUsage () {
		const { username, token } = this.config;
		if (!username || !token) {
			this.sendSocketNotification("COPILOT_ERROR", "Set username and token in config");
			return;
		}
		try {
			const response = await fetch(
				`https://api.github.com/users/${encodeURIComponent(username)}/settings/billing/premium_request/usage`,
				{
					headers: {
						Accept: "application/vnd.github+json",
						Authorization: "Bearer " + token,
						"X-GitHub-Api-Version": "2022-11-28"
					}
				}
			);
			if (!response.ok) {
				throw new Error(`GitHub API returned ${response.status}`);
			}
			const data = await response.json();
			this.sendSocketNotification("COPILOT_USAGE", this.summarize(data));
		} catch (err) {
			this.sendSocketNotification("COPILOT_ERROR", err.message);
		}
	},

	summarize (data) {
		const items = Array.isArray(data.usageItems) ? data.usageItems : [];
		const byModel = {};
		let totalRequests = 0;
		let totalCost = 0;
		items.forEach((item) => {
			const qty = Number(item.grossQuantity) || 0;
			totalRequests += qty;
			totalCost += Number(item.netAmount) || 0;
			const name = item.model || item.sku || "unknown";
			byModel[name] = (byModel[name] || 0) + qty;
		});
		const models = Object.entries(byModel)
			.map(([name, quantity]) => ({ name, quantity }))
			.sort((a, b) => b.quantity - a.quantity);
		return { totalRequests, totalCost, models };
	}
});
