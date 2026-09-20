import VM from "./vm.js";

function VMBrowser() {
	VM.call(this);
}

const p = (VMBrowser.prototype = new VM());

p.runInContext = (src, filename) => {
	if (filename) {
		src += `\n//# sourceURL=${filename}`;
	}
	// Indirect eval: runs in global scope (matching Node's runInThisContext)
	// and keeps bundlers from warning about direct eval.
	return (0, eval)(src);
};

p._resolvePath = () => {};

p._readText = () => {
	throw new Error("include() is not available in the browser environment");
};

export { VMBrowser };
export default VMBrowser;
