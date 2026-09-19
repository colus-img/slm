import slm from "../lib/slm.js";
import FS from "node:fs";
import { jest } from "@jest/globals";

describe("SLM core Express integration", () => {
	beforeEach(() => {
		// Mock FS.readFile
		jest.spyOn(FS, "readFile").mockImplementation((path, encoding, cb) => {
			if (path === "error.slm") {
				return cb("File read error");
			}
			cb(null, "p Hello ${this.name}");
		});
	});

	afterEach(() => {
		jest.restoreAllMocks();
	});

	test("createExpressEngine returns an isolated engine function", () => {
		const engine = slm.createExpressEngine();
		expect(typeof engine).toBe("function");
		expect(engine).not.toBe(slm.__express);
	});

	test("expressOpts returns an isolated engine (deprecated alias)", () => {
		const engine = slm.expressOpts({ format: "html" });
		expect(typeof engine).toBe("function");
		expect(engine).not.toBe(slm.__express);
	});

	test("__express renders template successfully", (done) => {
		const engine = slm.createExpressEngine();
		engine("test.slm", { name: "World", views: "/" }, (err, rendered) => {
			try {
				expect(err).toBeNull();
				expect(rendered).toBe("<p>Hello World</p>");
				done();
			} catch (e) {
				done(e);
			}
		});
	});

	test("__express returns error if FS.readFile fails", (done) => {
		const engine = slm.createExpressEngine();
		engine("error.slm", {}, (err, rendered) => {
			try {
				expect(err).toBeInstanceOf(Error);
				expect(err.message).toBe("File read error");
				done();
			} catch (e) {
				done(e);
			}
		});
	});

	test("__express uses cache on second render", (done) => {
		const engine = slm.createExpressEngine();
		engine(
			"cached.slm",
			{ name: "First", cache: true, views: "/" },
			(err1, rendered1) => {
				try {
					expect(err1).toBeNull();
					expect(rendered1).toBe("<p>Hello First</p>");

					jest
						.spyOn(FS, "readFile")
						.mockImplementation((path, encoding, cb) => {
							cb(null, "p Not Used");
						});

					engine(
						"cached.slm",
						{ name: "Second", cache: true, views: "/" },
						(err2, rendered2) => {
							try {
								expect(err2).toBeNull();
								expect(rendered2).toBe("<p>Hello Second</p>");
								done();
							} catch (e) {
								done(e);
							}
						},
					);
				} catch (e) {
					done(e);
				}
			},
		);
	});

	test("__express does not store cache when cache is falsy", (done) => {
		const engine = slm.createExpressEngine();
		engine("nocache.slm", { name: "First" }, (err1, rendered1) => {
			try {
				expect(err1).toBeNull();
				expect(rendered1).toBe("<p>Hello First</p>");
				expect(Object.keys(engine.cache)).toHaveLength(0);

				jest.spyOn(FS, "readFile").mockClear();
				engine("nocache.slm", { name: "Second" }, (err2, rendered2) => {
					try {
						expect(err2).toBeNull();
						expect(rendered2).toBe("<p>Hello Second</p>");
						expect(FS.readFile).toHaveBeenCalled();
						done();
					} catch (e) {
						done(e);
					}
				});
			} catch (e) {
				done(e);
			}
		});
	});

	test("__express catches compilation error", (done) => {
		jest.spyOn(FS, "readFile").mockImplementation((path, encoding, cb) => {
			cb(null, "= this.block("); // Missing parenthesis closure to throw CompileError
		});

		const engine = slm.createExpressEngine();
		engine("compile_error.slm", {}, (err, rendered) => {
			try {
				expect(err.message).toContain("missing )");
				expect(rendered).toBeNull();
				done();
			} catch (e) {
				done(e);
			}
		});
	});

	test("__express excludes reserved keys from the model", (done) => {
		jest.spyOn(FS, "readFile").mockImplementation((path, encoding, cb) => {
			cb(null, "p = this.cache");
		});
		const engine = slm.createExpressEngine();
		engine(
			"reserved.slm",
			{ cache: true, settings: { views: "/" }, _locals: {} },
			(err, rendered) => {
				try {
					expect(err).toBeNull();
					expect(rendered).toBe("<p></p>");
					done();
				} catch (e) {
					done(e);
				}
			},
		);
	});

	test("__express applies format per render call", (done) => {
		jest.spyOn(FS, "readFile").mockImplementation((path, encoding, cb) => {
			cb(null, "br");
		});
		const engine = slm.createExpressEngine();
		engine("fmt.slm", { format: "html" }, (err1, rendered1) => {
			try {
				expect(err1).toBeNull();
				expect(rendered1).toBe("<br>");
				engine("fmt.slm", {}, (err2, rendered2) => {
					try {
						expect(err2).toBeNull();
						expect(rendered2).toBe("<br />");
						done();
					} catch (e) {
						done(e);
					}
				});
			} catch (e) {
				done(e);
			}
		});
	});

	test("__express keeps separate cache entries per compile options", (done) => {
		jest.spyOn(FS, "readFile").mockImplementation((path, encoding, cb) => {
			cb(null, "br");
		});
		const engine = slm.createExpressEngine();
		engine("fmtcache.slm", { cache: true, format: "html" }, (err1, r1) => {
			try {
				expect(err1).toBeNull();
				expect(r1).toBe("<br>");
				engine("fmtcache.slm", { cache: true }, (err2, r2) => {
					try {
						expect(err2).toBeNull();
						expect(r2).toBe("<br />");
						expect(Object.keys(engine.cache)).toHaveLength(2);
						done();
					} catch (e) {
						done(e);
					}
				});
			} catch (e) {
				done(e);
			}
		});
	});

	test("engines with different options do not interfere", (done) => {
		jest.spyOn(FS, "readFile").mockImplementation((path, encoding, cb) => {
			cb(null, "#alpha id=\"beta\" Test it");
		});
		const dashEngine = slm.createExpressEngine({
			mergeAttrs: { class: " ", id: "-" },
		});
		const defaultEngine = slm.createExpressEngine();
		dashEngine("ids.slm", {}, (err1, r1) => {
			try {
				expect(err1).toBeNull();
				expect(r1).toBe('<div id="alpha-beta">Test it</div>');
				defaultEngine("ids.slm", {}, (err2) => {
					try {
						expect(err2).toBeInstanceOf(Error);
						expect(err2.message).toContain(
							"Multiple id attributes specified",
						);
						done();
					} catch (e) {
						done(e);
					}
				});
			} catch (e) {
				done(e);
			}
		});
	});
});
