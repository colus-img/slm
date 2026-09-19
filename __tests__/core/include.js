import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
import VMNode from "../../lib/vm_node.js";
import Template from "../../lib/template.js";

describe("include", () => {
	let template;
	let options;

	beforeEach(() => {
		template = new Template(VMNode);
		options = {
			basePath: `${__dirname}/../views`,
			filename: `${__dirname}/../views/index.slm`,
		};
	});

	test("outputs raw text with ==", async () => {
		const src = [
			'script type="application/ld+json"',
			'  == include("/ld.json")',
		].join("\n");
		expect(await template.renderAsync(src, {}, options)).toBe(
			'<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"slm-neo"}</script>',
		);
		expect(template.render(src, {}, options)).toBe(
			'<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"slm-neo"}</script>',
		);
	});

	test("escapes text with =", async () => {
		expect(
			await template.renderAsync('p = include("/ld.json")', {}, options),
		).toBe(
			"<p>{&quot;@context&quot;:&quot;https://schema.org&quot;,&quot;@type&quot;:&quot;WebSite&quot;,&quot;name&quot;:&quot;slm-neo&quot;}</p>",
		);
	});

	test("resolves relative to the current template", async () => {
		const relOptions = { filename: `${__dirname}/../views/index.slm` };
		expect(
			await template.renderAsync('p == include("ld.json")', {}, relOptions),
		).toBe(
			'<p>{"@context":"https://schema.org","@type":"WebSite","name":"slm-neo"}</p>',
		);
	});

	test("throws on missing file like partial", async () => {
		expect(() =>
			template.render('p = include("/no-such-file.json")', {}, options),
		).toThrow("ENOENT");
		await expect(
			template.renderAsync('p = include("/no-such-file.json")', {}, options),
		).rejects.toThrow("ENOENT");
	});
});
