const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function createModule(width, wrappers) {
	let definition;
	const warnings = [];
	const context = {
		Module: { register: (name, module) => { definition = module; } },
		Log: { warn: message => warnings.push(message) },
		document: {
			getElementById: id => wrappers[id] || null,
			createElement: () => ({ style: {} })
		}
	};
	vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "MMM-AIToken.js"), "utf8"), context);
	const instance = {
		...definition,
		identifier: "module-1",
		config: { ...definition.defaults, ...width },
		sendSocketNotification() {}
	};
	return { instance, warnings };
}

test("applies default and configured widths to each module wrapper", () => {
	const wrappers = { "module-1": { style: {} }, "module-2": { style: {} } };
	const first = createModule({}, wrappers).instance;
	const second = createModule({ maxWidth: 320 }, wrappers).instance;
	second.identifier = "module-2";
	first.start();
	second.start();
	first.getDom();
	second.error = "unavailable";
	second.getDom();
	assert.equal(wrappers["module-1"].style.width, "500px");
	assert.equal(wrappers["module-2"].style.width, "320px");
});

test("warns and uses the default for an invalid width", () => {
	for (const maxWidth of [0, -1, "320", NaN]) {
		const wrapper = { style: {} };
		const { instance, warnings } = createModule({ maxWidth }, { "module-1": wrapper });
		instance.start();
		instance.getDom();
		assert.equal(wrapper.style.width, "500px");
		assert.equal(warnings.length, 1);
	}
});
