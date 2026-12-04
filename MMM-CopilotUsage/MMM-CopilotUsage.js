Module.register("MMM-CopilotUsage", {
	defaults: {
		username: "",
		token: "",
		updateInterval: 15 * 60 * 1000,
		monthlyAllowance: 300,
		header: "GitHub Copilot Usage"
	},

	start () {
		this.usage = null;
		this.error = null;
		this.sendSocketNotification("COPILOT_CONFIG", this.config);
		setInterval(() => this.sendSocketNotification("COPILOT_FETCH", {}), this.config.updateInterval);
	},

	getStyles () {
		return ["MMM-CopilotUsage.css"];
	},

	socketNotificationReceived (notification, payload) {
		if (notification === "COPILOT_USAGE") {
			this.usage = payload;
			this.error = null;
		} else if (notification === "COPILOT_ERROR") {
			this.error = payload;
		} else {
			return;
		}
		this.updateDom();
	},

	getDom () {
		const wrapper = document.createElement("div");
		wrapper.className = "copilot-usage small";
		const title = document.createElement("div");
		title.className = "copilot-title bright";
		title.textContent = this.config.header;
		wrapper.appendChild(title);

		if (this.error) {
			const e = document.createElement("div");
			e.className = "dimmed";
			e.textContent = this.error;
			wrapper.appendChild(e);
			return wrapper;
		}
		if (!this.usage) {
			const l = document.createElement("div");
			l.className = "dimmed";
			l.textContent = "Loading...";
			wrapper.appendChild(l);
			return wrapper;
		}

		const used = this.usage.totalRequests;
		const allowance = this.config.monthlyAllowance;
		const pct = allowance > 0 ? Math.min(100, Math.round((used / allowance) * 100)) : 0;

		const text = document.createElement("div");
		text.textContent = `${used.toFixed(1)} / ${allowance} premium requests (${pct}%)`;
		wrapper.appendChild(text);

		const bar = document.createElement("div");
		bar.className = "copilot-bar";
		const fill = document.createElement("div");
		fill.className = "copilot-bar-fill";
		fill.style.width = `${pct}%`;
		bar.appendChild(fill);
		wrapper.appendChild(bar);

		this.usage.models.forEach((m) => {
			const row = document.createElement("div");
			row.className = "dimmed";
			row.textContent = `${m.name}: ${m.quantity.toFixed(1)}`;
			wrapper.appendChild(row);
		});

		if (this.usage.totalCost > 0) {
			const cost = document.createElement("div");
			cost.textContent = `Overage: $${this.usage.totalCost.toFixed(2)}`;
			wrapper.appendChild(cost);
		}
		return wrapper;
	}
});
