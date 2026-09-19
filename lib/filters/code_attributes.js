import Slm from "./slm.js";

function CodeAttributes(mergeAttrs) {
	//this._attr = null;
	this._mergeAttrs = mergeAttrs;
}

const p = (CodeAttributes.prototype = new Slm());

p._effectiveMergeAttrs = function () {
	return (this.options && this.options.mergeAttrs) || this._mergeAttrs;
};

p.on_html_attrs = p._shiftAndCompileMulti;

p.on_html_attr = function (exps) {
	const name = exps[2],
		value = exps[3];
	if (
		value[0] === "slm" &&
		value[1] === "attrvalue" &&
		!this._effectiveMergeAttrs()[name]
	) {
		// We handle the attribute as a boolean attribute
		const escape = value[2],
			code = value[3];
		switch (code) {
			case "true":
				return ["html", "attr", name, ["multi"]];
			case "false":
			case "null":
			case "undefined":
				return ["multi"];
			default:
				const tmp = this._uniqueName();
				return [
					"multi",
					[
						"code",
						`var ${tmp}=${this.options.useAsync ? "await " : ""}${code}`,
					],
					[
						"switch",
						tmp,
						[
							"true",
							["multi", ["html", "attr", name, ["multi"]], ["code", "break"]],
						],
						["false", ["multi"]],
						["undefined", ["multi"]],
						["null", ["code", "break"]],
						[
							"default",
							["html", "attr", name, ["escape", escape, ["dynamic", tmp]]],
						],
					],
				];
		}
	} else {
		// Attribute with merging
		this._attr = name;
		return Slm.prototype.on_html_attr.call(this, exps);
	}
};

p.on_slm_attrvalue = function (exps) {
	const escape = exps[2],
		code = exps[3];
	// We perform attribute merging on Array values
	const delimiter = this._effectiveMergeAttrs()[this._attr];
	if (delimiter) {
		const tmp = this._uniqueName();
		if (this.options.useAsync) {
			return [
				"multi",
				[
					"code",
					`var ${tmp}=await (async (v) => Array.isArray(v) ? Promise.all(vm.flatten(v, false)) : v)(${code});`,
				],
				[
					"if",
					`${tmp} instanceof Array`,
					[
						"multi",
						["code", `${tmp}=vm.rejectEmpty(${tmp});`],
						["escape", escape, ["dynamic", `${tmp}.join("${delimiter}")`]],
					],
					["escape", escape, ["dynamic", tmp]],
				],
			];
		}
		return [
			"multi",
			["code", `var ${tmp}=${code};`],
			[
				"if",
				`${tmp} instanceof Array`,
				[
					"multi",
					["code", `${tmp}=vm.rejectEmpty(vm.flatten(${tmp}));`],
					["escape", escape, ["dynamic", `${tmp}.join("${delimiter}")`]],
				],
				["escape", escape, ["dynamic", tmp]],
			],
		];
	}
	return [
		"escape",
		escape,
		["dynamic", this.options.useAsync ? `await ${code}` : code],
	];
};

export default CodeAttributes;
