import Slm from "./slm.js";

function AttrMerge(mergeAttrs, sortAttrs) {
	this._mergeAttrs = mergeAttrs;
	this._sortAttrs = sortAttrs;
}

const p = (AttrMerge.prototype = new Slm());

p._effectiveMergeAttrs = function () {
	return (this.options && this.options.mergeAttrs) || this._mergeAttrs;
};

p._effectiveSortAttrs = function () {
	if (this.options && this.options.sortAttrs !== undefined) {
		return this.options.sortAttrs;
	}
	return this._sortAttrs !== undefined ? this._sortAttrs : true;
};

p.on_html_attrs = function (exps) {
	const mergeAttrs = this._effectiveMergeAttrs();
	const names = [],
		values = {};
	for (let i = 2, l = exps.length; i < l; i++) {
		const attr = exps[i];
		const name = attr[2].toString(),
			val = attr[3];
		if (values[name]) {
			if (!mergeAttrs[name]) {
				throw new Error(`Multiple ${name} attributes specified`);
			}

			values[name].push(val);
		} else {
			values[name] = [val];
			names.push(name);
		}
	}

	if (this._effectiveSortAttrs() !== false) {
		names.sort();
	}

	return this._merge(names, values, mergeAttrs);
};

p._merge = function (names, values, mergeAttrs) {
	mergeAttrs = mergeAttrs || this._effectiveMergeAttrs();
	const attrs = [];
	for (let i = 0, il = names.length; i < il; i++) {
		const name = names[i];
		const value = values[name],
			delimiter = mergeAttrs[name];
		if (delimiter && value.length > 1) {
			let all = false;
			const exp = ["multi"];
			for (let k = 0, kl = value.length; k < kl; k++) {
				const kv = value[k];
				all = this._isContainNonEmptyStatic(kv);
				if (!all) {
					break;
				}
			}
			if (all) {
				for (let j = 0, jl = value.length; j < jl; j++) {
					const jv = value[j];
					if (j) {
						exp.push(["static", delimiter]);
					}
					exp.push(jv);
				}
				attrs[i] = ["html", "attr", name, exp];
			} else {
				const captures = this._uniqueName();
				exp.push(["code", `var ${captures}=[];`]);
				for (let a = 0, al = value.length; a < al; a++) {
					exp.push([
						"capture",
						`${captures}[${a}]`,
						`${captures}[${a}]='';`,
						value[a],
					]);
				}
				exp.push([
					"dynamic",
					`vm.rejectEmpty(${captures}).join("${delimiter}")`,
				]);
				attrs[i] = ["html", "attr", name, exp];
			}
		} else {
			attrs[i] = ["html", "attr", name, value[0]];
		}
	}

	return ["html", "attrs"].concat(attrs);
};

export default AttrMerge;
