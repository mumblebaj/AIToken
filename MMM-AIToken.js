Module.register("MMM-AIToken", {
	defaults: {
		username: "",
		token: "",
		days: 14,
		interval: 3600000,
		header: "Copilot usage",
		maxWidth: 500,
		barMaxHeight: 96,
		showScale: true,
		modelColors: {}
	},

	start() {
		if (!Number.isFinite(this.config.maxWidth) || this.config.maxWidth <= 0) {
			Log.warn("MMM-AIToken: maxWidth must be a positive number of pixels; using 500.");
			this.config.maxWidth = this.defaults.maxWidth;
		}
		this.data_ = null;
		this.error = null;
		this.sendSocketNotification("AITOKEN_START", {
			username: this.config.username,
			token: this.config.token,
			days: this.config.days,
			interval: this.config.interval
		});
	},

	getStyles() { return ["MMM-AIToken.css"]; },
	getHeader() { return this.config.header; },

	socketNotificationReceived(notification, payload) {
		if (notification === "AITOKEN_DATA") {
			this.data_ = payload;
			this.error = null;
		} else if (notification === "AITOKEN_ERROR") {
			this.error = payload;
		} else {
			return;
		}
		this.updateDom();
	},

	getDom() {
		const moduleWrapper = document.getElementById(this.identifier);
		if (moduleWrapper) moduleWrapper.style.width = `${this.config.maxWidth}px`;
		const w = document.createElement("div");
		w.className = "aitoken";
		if (this.error) {
			w.textContent = `Copilot usage error: ${this.error}`;
			return w;
		}
		if (!this.data_) {
			w.textContent = "…";
			return w;
		}

		const days = this.data_.days;
		const series = this.buildSeries(days);
		const peak = Math.max(1, ...days.map(d => d.total));
		const H = this.config.barMaxHeight;

		if (this.config.showScale) {
			const scale = document.createElement("div");
			scale.className = "at-scale";
			scale.append("Premium requests / day");
			const range = document.createElement("span");
			range.append("0 – ");
			const b = document.createElement("b");
			b.textContent = this.fmt(peak);
			range.appendChild(b);
			scale.appendChild(range);
			w.appendChild(scale);
		}

		const chart = document.createElement("div");
		chart.className = "at-chart";
		chart.style.height = `${H + 16}px`;
		days.forEach((day, i) => {
			const col = document.createElement("div");
			col.className = "at-col";
			const stack = document.createElement("div");
			stack.className = "at-stack" + (i === days.length - 1 ? " at-today" : "");
			series.forEach(item => {
				const value = day.models[item.model] || 0;
				if (value > 0) stack.appendChild(this.bar(Math.max(Math.round((value / peak) * H), 2), item.color));
			});
			col.appendChild(stack);
			const label = document.createElement("div");
			label.className = "at-day";
			const date = new Date(`${day.date}T12:00:00`);
			label.textContent = date.getDay() === 1 || i === 0 ? day.date.slice(8) : "";
			col.appendChild(label);
			chart.appendChild(col);
		});
		w.appendChild(chart);

		const legend = document.createElement("div");
		legend.className = "at-legend";
		series.forEach(item => {
			const entry = document.createElement("span");
			entry.className = "at-li";
			const dot = document.createElement("i");
			dot.className = "at-dot";
			dot.style.background = item.color;
			entry.appendChild(dot);
			entry.append(`${item.model} `);
			const b = document.createElement("b");
			b.textContent = this.fmt(item.total);
			entry.appendChild(b);
			legend.appendChild(entry);
		});
		w.appendChild(legend);

		const grand = days.reduce((sum, d) => sum + d.total, 0);
		const today = days[days.length - 1].total;
		const sum = document.createElement("div");
		sum.className = "at-sum";
		const left = document.createElement("span");
		left.append("Total: ");
		const lb = document.createElement("b");
		lb.textContent = this.fmt(grand);
		left.appendChild(lb);
		const right = document.createElement("span");
		right.append("Today: ");
		const rb = document.createElement("b");
		rb.textContent = this.fmt(today);
		right.appendChild(rb);
		sum.append(left, right);
		w.appendChild(sum);
		return w;
	},

	buildSeries(days) {
		const totals = {};
		days.forEach(d => {
			for (const [model, value] of Object.entries(d.models)) totals[model] = (totals[model] || 0) + value;
		});
		return Object.keys(totals)
			.sort((a, b) => totals[b] - totals[a])
			.map((model, index) => ({
				model,
				total: totals[model],
				color: this.safeColor(this.config.modelColors[model], this.palette(index))
			}));
	},

	palette(index) {
		return ["#c96f4a", "#5aa6d8", "#8abf69", "#b58ad8", "#e0a84f", "#62b8a7"][index % 6];
	},

	safeColor(value, fallback) {
		return typeof value === "string" && /^#[0-9a-f]{3,8}$/i.test(value) ? value : fallback;
	},

	fmt(value) {
		const n = Number(value || 0);
		return n >= 100 ? Math.round(n).toLocaleString() : (Math.round(n * 10) / 10).toLocaleString();
	},

	bar(h, color) {
		const b = document.createElement("div");
		b.className = "at-bar";
		b.style.height = `${h}px`;
		b.style.setProperty("--bar-col", color);
		return b;
	}
});
