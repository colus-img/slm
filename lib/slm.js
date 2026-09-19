import Template from "./template.js";
import VMNode from "./vm_node.js";
import FS from "node:fs";
import Path from "node:path";

const template = new Template(VMNode);

const slm = template.exports();

// Keys owned by Express or the engine itself. Everything else in the
// engine options object is treated as template model data.
const EXPRESS_RESERVED_KEYS = ["settings", "cache", "_locals"];

// Compile-affecting options accepted per render call through the Express
// path. `attrDelims` is intentionally excluded: Parser prebuilds its
// regexes at construction time, so it remains constructor-only
// (see `createExpressEngine` / `expressOpts`).
const EXPRESS_COMPILE_OPTION_KEYS = [
	"useCache",
	"basePath",
	"contentName",
	"require",
	"autoDestructuring",
	"destructuringExclude",
	"helpersName",
	"format",
	"mergeAttrs",
];

function splitExpressOptions(path, options) {
	const compileOptions = { filename: path, basePath: Path.dirname(path) };
	const model = {};
	for (const key of Object.keys(options)) {
		if (EXPRESS_RESERVED_KEYS.includes(key)) {
			continue;
		}
		if (EXPRESS_COMPILE_OPTION_KEYS.includes(key)) {
			compileOptions[key] = options[key];
		} else {
			model[key] = options[key];
		}
	}
	// Express itself provides no `views` field on the engine options, but
	// accept it (and `settings.views`) as a `basePath` override for
	// backward compatibility.
	const views = options.views ?? options.settings?.views;
	if (views) {
		compileOptions.basePath = views;
	}
	// Express `cache` flag doubles as the VM loader cache switch.
	compileOptions.useCache = options.cache;
	return { compileOptions, model };
}

function cacheKeyFor(path, compileOptions) {
	const { filename, ...rest } = compileOptions;
	return `${path}::${JSON.stringify(rest, (_, v) =>
		typeof v === "function" ? `function:${v.toString()}` : v,
	)}`;
}

// Creates an isolated Express view engine. Each engine owns its Template
// and its compilation cache, so multiple apps with different options never
// interfere with each other and module state is never reassigned.
function createExpressEngine(engineOptions = {}) {
	const engineTemplate = new Template(VMNode, engineOptions);
	const compile = engineTemplate.compileAsync.bind(engineTemplate);
	const cache = {};

	const expressFn = (path, options, fn) => {
		if (typeof options === "function") {
			fn = options;
			options = {};
		}
		const opts = options || {};
		let compileOptions, model;
		try {
			({ compileOptions, model } = splitExpressOptions(path, opts));
		} catch (e) {
			fn(e, null);
			return;
		}
		const useCache = Boolean(opts.cache);
		const key = cacheKeyFor(path, compileOptions);
		const run = (compiled) => {
			compiled(model).then((rendered) => fn(null, rendered), fn);
		};
		if (useCache && cache[key]) {
			run(cache[key]);
			return;
		}
		FS.readFile(path, "utf-8", (err, src) => {
			if (err) {
				return fn(new Error(err));
			}
			try {
				const compiled = compile(src, compileOptions);
				if (useCache) {
					cache[key] = compiled;
				}
				run(compiled);
			} catch (e) {
				fn(e, null);
			}
		});
	};

	expressFn.cache = cache;
	expressFn.engineTemplate = engineTemplate;
	return expressFn;
}

slm.__express = createExpressEngine();
slm.createExpressEngine = createExpressEngine;

// Deprecated: previously rebuilt the shared module state, which never
// reached already-imported consumers (ESM snapshot export) and leaked
// options across apps. Now simply returns an isolated engine.
slm.expressOpts = function (options) {
	return createExpressEngine(options);
};

export default slm;
