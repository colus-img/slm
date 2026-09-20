import Template from "../lib/template.js";
import VMNode from "../lib/vm_node.js";

describe("Template", () => {
	it("should parse src with default options", () => {
		const tmpl = new Template(VMNode);
		// This covers `options = {}` default parameter
		expect(tmpl.src("p", undefined)).toBeDefined();
	});

	it("should not use cache if explicitly disabled", () => {
		const tmpl = new Template(VMNode);
		const vm = new tmpl.VM();
		// Passing { useCache: false } will make options.useCache === false and !== undefined
		tmpl.exec("p", { useCache: false }, vm);
		expect(vm._load).toBe(vm._loadWithoutCache);
	});

	describe("per-call options", () => {
		it("applies format per render call", async () => {
			const tmpl = new Template(VMNode);
			expect(tmpl.render("br", {})).toBe("<br />");
			expect(tmpl.render("br", {}, { format: "html" })).toBe("<br>");
			expect(await tmpl.renderAsync("br", {}, { format: "html" })).toBe("<br>");
			// Constructor default is unchanged by per-call overrides
			expect(tmpl.render("br", {})).toBe("<br />");
		});

		it("applies constructor format as default", () => {
			const tmpl = new Template(VMNode, { format: "html" });
			expect(tmpl.render("br", {})).toBe("<br>");
		});

		it("resolves helpersName per render call", () => {
			const tmpl = new Template(VMNode);
			const model = {
				title: "hi",
				myhelpers: { upper: (v) => v.toUpperCase() },
			};
			expect(
				tmpl.render("p = upper(title)", model, { helpersName: "myhelpers" }),
			).toBe("<p>HI</p>");
		});

		it("resolves constructor helpersName as default", () => {
			const tmpl = new Template(VMNode, { helpersName: "myhelpers" });
			const model = {
				title: "hi",
				myhelpers: { upper: (v) => v.toUpperCase() },
			};
			expect(tmpl.render("p = upper(title)", model, {})).toBe("<p>HI</p>");
		});

		it("applies mergeAttrs per render call", () => {
			const tmpl = new Template(VMNode);
			expect(
				tmpl.render(
					'#alpha id="beta" Test it',
					{},
					{
						mergeAttrs: { class: " ", id: "-" },
					},
				),
			).toBe('<div id="alpha-beta">Test it</div>');
			expect(() => tmpl.render('#alpha id="beta" Test it', {})).toThrow(
				"Multiple id attributes specified",
			);
		});
	});
});
