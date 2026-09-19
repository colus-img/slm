import Slm from "./slm.js";

function AttrRemove(removeEmptyAttrs) {
	this._removeEmptyAttrs = removeEmptyAttrs;
}

AttrRemove.prototype = new Slm();

AttrRemove.prototype._effectiveRemoveEmptyAttrs = function () {
	return (this.options && this.options.mergeAttrs) || this._removeEmptyAttrs;
};

AttrRemove.prototype.on_html_attr = function (exps) {
	const name = exps[2],
		value = exps[3];
	if (this._effectiveRemoveEmptyAttrs()[name.toString()] === undefined) {
		return Slm.prototype.on_html_attr.call(this, exps);
	}

	if (this._isContainNonEmptyStatic(value)) {
		return ["html", "attr", name, value];
	}

	const tmp = this._uniqueName();
	return [
		"multi",
		["capture", tmp, `var ${tmp}='';`, this.compile(value)],
		["if", `${tmp}.length`, ["html", "attr", name, ["dynamic", tmp]]],
	];
};

export default AttrRemove;
