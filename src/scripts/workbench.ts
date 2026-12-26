// Interactive Cyber Security Workbench — 100% client-side Web Crypto API, zero innerHTML/eval.

const statusRegion = document.getElementById("workbench-status");

function announce(message: string): void {
	if (!statusRegion) return;
	statusRegion.textContent = message;
}

async function copyText(text: string, button: HTMLButtonElement, label: string): Promise<void> {
	const original = button.textContent ?? "Salin";
	try {
		if (navigator.clipboard?.writeText) {
			await navigator.clipboard.writeText(text);
		} else {
			const textarea = document.createElement("textarea");
			textarea.value = text;
			textarea.setAttribute("readonly", "");
			textarea.style.position = "fixed";
			textarea.style.opacity = "0";
			document.body.appendChild(textarea);
			textarea.select();
			document.execCommand("copy");
			document.body.removeChild(textarea);
		}
		button.textContent = "Tersalin!";
		announce(`${label} berhasil disalin ke clipboard.`);
		window.setTimeout(() => {
			button.textContent = original;
		}, 1800);
	} catch {
		announce("Gagal menyalin otomatis. Silakan salin secara manual.");
	}
}

function bytesToHex(bytes: Uint8Array): string {
	return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function bytesToBase64(bytes: Uint8Array): string {
	let binary = "";
	for (const b of bytes) {
		binary += String.fromCharCode(b);
	}
	return btoa(binary);
}

// 1. Security Headers & CSP Generator
function initHeadersGenerator(): void {
	const stackSelect = document.getElementById("hdr-stack") as HTMLSelectElement | null;
	const frameSelect = document.getElementById("hdr-frame") as HTMLSelectElement | null;
	const strictCsp = document.getElementById("hdr-strict-csp") as HTMLInputElement | null;
	const permissions = document.getElementById("hdr-permissions") as HTMLInputElement | null;
	const coopCorp = document.getElementById("hdr-coop-corp") as HTMLInputElement | null;
	const output = document.getElementById("hdr-output");
	const copyBtn = document.getElementById("hdr-copy") as HTMLButtonElement | null;
	if (!stackSelect || !frameSelect || !strictCsp || !permissions || !coopCorp || !output) return;

	const render = (): void => {
		const stack = stackSelect.value;
		const frame = frameSelect.value === "SAMEORIGIN" ? "SAMEORIGIN" : "DENY";
		const frameDirective = frame === "SAMEORIGIN" ? "'self'" : "'none'";
		const cspValue = strictCsp.checked
			? `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors ${frameDirective}; form-action 'self'; upgrade-insecure-requests`
			: `default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors ${frameDirective}`;

		const headers: Array<[string, string]> = [
			["Content-Security-Policy", cspValue],
			["X-Content-Type-Options", "nosniff"],
			["X-Frame-Options", frame],
			["Referrer-Policy", "strict-origin-when-cross-origin"],
		];
		if (permissions.checked) {
			headers.push(["Permissions-Policy", "camera=(), microphone=(), geolocation=()"]);
		}
		if (coopCorp.checked) {
			headers.push(["Cross-Origin-Opener-Policy", "same-origin-allow-popups"]);
			headers.push(["Cross-Origin-Resource-Policy", "same-origin"]);
		}

		let snippet = "";
		if (stack === "static") {
			const jsonObj = {
				cleanUrls: true,
				trailingSlash: false,
				headers: [
					{
						source: "**",
						headers: headers.map(([key, value]) => ({ key, value })),
					},
				],
			};
			snippet = JSON.stringify(jsonObj, null, 2);
		} else if (stack === "laravel") {
			const lines = headers.map(([k, v]) => `        $response->headers->set('${k}', "${v}");`);
			snippet = [
				"<?php",
				"// app/Http/Middleware/SecurityHeaders.php",
				"namespace App\\Http\\Middleware;",
				"",
				"use Closure;",
				"use Illuminate\\Http\\Request;",
				"use Symfony\\Component\\HttpFoundation\\Response;",
				"",
				"class SecurityHeaders",
				"{",
				"    public function handle(Request $request, Closure $next): Response",
				"    {",
				"        $response = $next($request);",
				...lines,
				"        $response->headers->remove('X-Powered-By');",
				"        return $response;",
				"    }",
				"}",
			].join("\n");
		} else if (stack === "node") {
			const lines = headers.map(([k, v]) => `  res.setHeader('${k}', "${v}");`);
			snippet = [
				"// Express middleware (aktifkan juga: app.disable('x-powered-by'))",
				"app.disable('x-powered-by');",
				"app.use((req, res, next) => {",
				...lines,
				"  next();",
				"});",
			].join("\n");
		} else {
			const lines = headers.map(([k, v]) => `    response.headers["${k}"] = "${v}"`);
			snippet = [
				"# FastAPI middleware",
				"@app.middleware(\"http\")",
				"async def add_security_headers(request, call_next):",
				"    response = await call_next(request)",
				...lines,
				"    return response",
			].join("\n");
		}

		output.textContent = snippet;
	};

	[stackSelect, frameSelect, strictCsp, permissions, coopCorp].forEach((el) => {
		el.addEventListener("change", render);
	});

	copyBtn?.addEventListener("click", () => {
		void copyText(output.textContent ?? "", copyBtn, "Konfigurasi header");
	});

	render();
}

// 2. Simulator Security Scorecard Portal Apps (mirrors SecurityAuditService.php weights)
interface ScorecardItem {
	id: string;
	label: string;
	points: number;
	critical?: boolean;
	hint: string;
}

const SCORECARD_ITEMS: ScorecardItem[] = [
	{ id: "sc-repo", label: "Tidak ada file sensitif (.env, .key, .sql) di repo", points: 20, critical: true, hint: "Hapus file rahasia dari riwayat git dan rotasi kredensial." },
	{ id: "sc-gitignore", label: "File .gitignore tersedia di root repository", points: 10, hint: "Tambahkan .gitignore untuk mengabaikan .env dan node_modules/." },
	{ id: "sc-cve", label: "0 CVE pada dependensi (OSV.dev)", points: 15, hint: "Perbarui paket lewat npm audit / composer update." },
	{ id: "sc-csp", label: "Header Content-Security-Policy aktif", points: 10, hint: "Tambahkan CSP dengan script-src ketat di response HTTP." },
	{ id: "sc-nosniff", label: "Header X-Content-Type-Options: nosniff aktif", points: 7, hint: "Aktifkan nosniff agar browser tidak menebak MIME type." },
	{ id: "sc-frame", label: "Proteksi clickjacking (X-Frame-Options / frame-ancestors)", points: 7, hint: "Set X-Frame-Options: DENY atau SAMEORIGIN." },
	{ id: "sc-referrer", label: "Header Referrer-Policy aktif", points: 6, hint: "Gunakan strict-origin-when-cross-origin." },
	{ id: "sc-perm", label: "Header Permissions-Policy aktif", points: 5, hint: "Nonaktifkan camera/microphone/geolocation jika tidak dipakai." },
	{ id: "sc-powered", label: "Header X-Powered-By disembunyikan", points: 5, hint: "Matikan expose_php atau app.disable('x-powered-by')." },
	{ id: "sc-env", label: "Endpoint /.env tidak dapat diakses publik", points: 10, critical: true, hint: "Pastikan root web hanya mengarah ke public/ atau dist/." },
	{ id: "sc-git", label: "Endpoint /.git/config tidak dapat diakses publik", points: 5, critical: true, hint: "Blokir path /.git di web server atau proxy." },
];

function initScorecardSimulator(): void {
	const scoreEl = document.getElementById("sc-score");
	const gradeEl = document.getElementById("sc-grade");
	const barEl = document.getElementById("sc-bar");
	const capNote = document.getElementById("sc-cap-note");
	const tipsList = document.getElementById("sc-tips");
	if (!scoreEl || !gradeEl || !barEl || !capNote || !tipsList) return;

	const calculate = (): void => {
		let earned = 0;
		let criticalFail = false;
		const missing: ScorecardItem[] = [];

		for (const item of SCORECARD_ITEMS) {
			const box = document.getElementById(item.id) as HTMLInputElement | null;
			if (box?.checked) {
				earned += item.points;
			} else {
				missing.push(item);
				if (item.critical) {
					criticalFail = true;
				}
			}
		}

		const finalScore = criticalFail ? Math.min(earned, 55) : earned;
		const grade =
			finalScore >= 95 ? "A+" :
			finalScore >= 85 ? "A" :
			finalScore >= 75 ? "B" :
			finalScore >= 60 ? "C" :
			finalScore >= 40 ? "D" : "F";

		scoreEl.textContent = `${finalScore}/100`;
		gradeEl.textContent = grade;
		gradeEl.className = "score-grade";
		if (finalScore < 60) {
			gradeEl.classList.add("grade-low");
		} else if (finalScore < 85) {
			gradeEl.classList.add("grade-mid");
		}

		barEl.style.inlineSize = `${finalScore}%`;
		barEl.style.backgroundColor =
			finalScore >= 85 ? "#10b981" :
			finalScore >= 60 ? "#f59e0b" : "#e11d48";

		capNote.hidden = !criticalFail;

		const nodes: HTMLLIElement[] = [];
		if (missing.length === 0) {
			const li = document.createElement("li");
			li.className = "alert-item ok";
			li.textContent = "Semua 11 pemeriksaan lolos. Aplikasi memenuhi standar teladan Grade A+ (100/100).";
			nodes.push(li);
		} else {
			for (const item of missing) {
				const li = document.createElement("li");
				li.className = item.critical ? "alert-item danger" : "alert-item warn";
				li.textContent = `${item.label} (−${item.points} poin): ${item.hint}`;
				nodes.push(li);
			}
		}
		tipsList.replaceChildren(...nodes);
	};

	SCORECARD_ITEMS.forEach((item) => {
		document.getElementById(item.id)?.addEventListener("change", calculate);
	});

	calculate();
}

// 3. Password Strength Analyzer & CSPRNG Secret Generator
const WORD_LIST = [
	"kuningan", "ciremai", "kampus", "pelangi", "gerbang", "pelita", "satria", "cahaya",
	"bintang", "samudra", "angkasa", "mentari", "pohon", "danau", "lembah", "puncak",
	"sandi", "perisai", "amanah", "harmoni", "lestari", "mandiri", "cerdas", "karya",
	"digital", "jaringan", "server", "enkripsi", "komputer", "algoritma", "logika", "sinyal",
	"awan", "hujan", "angin", "ombak", "batu", "kayu", "besi", "perak",
	"merah", "biru", "hijau", "putih", "senja", "fajar", "malam", "pagi",
	"surya", "bulan", "komet", "orbit", "lensa", "prisma", "kompas", "peta",
	"jurnal", "catatan", "pustaka", "dosen", "kelas", "labor", "modul", "kode",
];

function randomInt(max: number): number {
	const arr = new Uint32Array(1);
	const limit = Math.floor(0x1_0000_0000 / max) * max;
	let value = 0;
	do {
		crypto.getRandomValues(arr);
		value = arr[0];
	} while (value >= limit);
	return value % max;
}

function initSecretTools(): void {
	const pwInput = document.getElementById("pw-input") as HTMLInputElement | null;
	const pwBar = document.getElementById("pw-bar");
	const pwSummary = document.getElementById("pw-summary");
	const pwTips = document.getElementById("pw-tips");

	const webhookOut = document.getElementById("sec-webhook");
	const appKeyOut = document.getElementById("sec-appkey");
	const phraseOut = document.getElementById("sec-phrase");
	const regenBtn = document.getElementById("sec-regen") as HTMLButtonElement | null;

	const generateSecrets = (): void => {
		const hexBytes = new Uint8Array(32);
		crypto.getRandomValues(hexBytes);
		const webhook = bytesToHex(hexBytes);

		const keyBytes = new Uint8Array(32);
		crypto.getRandomValues(keyBytes);
		const appKey = `base64:${bytesToBase64(keyBytes)}`;

		const words = Array.from({ length: 4 }, () => WORD_LIST[randomInt(WORD_LIST.length)]);
		const suffix = randomInt(90) + 10;
		const phrase = `${words.join("-")}-${suffix}`;

		if (webhookOut) webhookOut.textContent = webhook;
		if (appKeyOut) appKeyOut.textContent = appKey;
		if (phraseOut) phraseOut.textContent = phrase;
	};

	const analyzePassword = (): void => {
		if (!pwInput || !pwBar || !pwSummary || !pwTips) return;
		const pw = pwInput.value;
		if (!pw) {
			pwBar.style.inlineSize = "0%";
			pwSummary.textContent = "Ketik sandi uji untuk menghitung entropi secara lokal (tidak dikirim ke server).";
			pwTips.replaceChildren();
			return;
		}

		let pool = 0;
		const hasLower = /[a-z]/.test(pw);
		const hasUpper = /[A-Z]/.test(pw);
		const hasDigit = /\d/.test(pw);
		const hasSymbol = /[^a-zA-Z0-9]/.test(pw);
		if (hasLower) pool += 26;
		if (hasUpper) pool += 26;
		if (hasDigit) pool += 10;
		if (hasSymbol) pool += 32;

		const entropy = Math.round(pw.length * Math.log2(Math.max(pool, 1)));
		const commonPenalty = /(password|12345|qwerty|admin|uniku|rahasia)/i.test(pw) ? 25 : 0;
		const effective = Math.max(0, entropy - commonPenalty);
		const pct = Math.min(100, Math.round((effective / 90) * 100));

		const label =
			effective >= 75 ? "Sangat Kuat" :
			effective >= 55 ? "Kuat" :
			effective >= 35 ? "Sedang" : "Lemah";

		pwBar.style.inlineSize = `${pct}%`;
		pwBar.style.backgroundColor =
			effective >= 75 ? "#10b981" :
			effective >= 55 ? "#0071e3" :
			effective >= 35 ? "#f59e0b" : "#e11d48";

		pwSummary.textContent = `${label} · ±${effective} bit entropi (${pw.length} karakter)`;

		const tips: HTMLLIElement[] = [];
		const addTip = (text: string, cls: string) => {
			const li = document.createElement("li");
			li.className = `alert-item ${cls}`;
			li.textContent = text;
			tips.push(li);
		};
		if (pw.length < 12) addTip("Panjang sandi sebaiknya minimal 12–16 karakter.", "warn");
		if (!hasUpper || !hasLower) addTip("Gabungkan huruf besar dan kecil untuk memperluas ruang karakter.", "warn");
		if (!hasDigit || !hasSymbol) addTip("Tambahkan angka atau simbol (atau gunakan passphrase 4+ kata acak).", "warn");
		if (commonPenalty > 0) addTip("Pola umum (admin/password/12345/uniku) sangat mudah ditebak wordlist.", "danger");
		if (tips.length === 0) addTip("Kombinasi panjang dan variasi karakter sudah baik. Simpan di password manager.", "ok");
		pwTips.replaceChildren(...tips);
	};

	pwInput?.addEventListener("input", analyzePassword);
	regenBtn?.addEventListener("click", () => {
		generateSecrets();
		announce("Secret baru berhasil dibuat menggunakan CSPRNG.");
	});

	document.querySelectorAll<HTMLButtonElement>("[data-copy-target]").forEach((btn) => {
		btn.addEventListener("click", () => {
			const targetId = btn.getAttribute("data-copy-target");
			const target = targetId ? document.getElementById(targetId) : null;
			if (target) {
				void copyText(target.textContent ?? "", btn, btn.getAttribute("data-copy-label") ?? "Secret");
			}
		});
	});

	generateSecrets();
	analyzePassword();
}

// 4. Offline JWT Inspector & SHA-256 / HMAC-SHA256 Calculator
function decodeBase64Url(input: string): string {
	const padded = input.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(input.length / 4) * 4, "=");
	const binary = atob(padded);
	const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
	return new TextDecoder().decode(bytes);
}

function initCryptoInspector(): void {
	const jwtInput = document.getElementById("jwt-input") as HTMLTextAreaElement | null;
	const jwtSampleBtn = document.getElementById("jwt-sample") as HTMLButtonElement | null;
	const jwtHeaderOut = document.getElementById("jwt-header");
	const jwtPayloadOut = document.getElementById("jwt-payload");
	const jwtWarnings = document.getElementById("jwt-warnings");

	const inspectJwt = (): void => {
		if (!jwtInput || !jwtHeaderOut || !jwtPayloadOut || !jwtWarnings) return;
		const token = jwtInput.value.trim();
		if (!token) {
			jwtHeaderOut.textContent = "—";
			jwtPayloadOut.textContent = "—";
			jwtWarnings.replaceChildren();
			return;
		}
		const parts = token.split(".");
		if (parts.length !== 3) {
			jwtHeaderOut.textContent = "Format JWT harus terdiri dari 3 segmen dipisah titik (header.payload.signature).";
			jwtPayloadOut.textContent = "—";
			const li = document.createElement("li");
			li.className = "alert-item danger";
			li.textContent = "Struktur token bukan JWT yang valid.";
			jwtWarnings.replaceChildren(li);
			return;
		}

		try {
			const headerObj = JSON.parse(decodeBase64Url(parts[0])) as Record<string, unknown>;
			const payloadObj = JSON.parse(decodeBase64Url(parts[1])) as Record<string, unknown>;
			jwtHeaderOut.textContent = JSON.stringify(headerObj, null, 2);
			jwtPayloadOut.textContent = JSON.stringify(payloadObj, null, 2);

			const notices: HTMLLIElement[] = [];
			const addNotice = (text: string, cls: string) => {
				const li = document.createElement("li");
				li.className = `alert-item ${cls}`;
				li.textContent = text;
				notices.push(li);
			};

			const alg = String(headerObj.alg ?? "").toLowerCase();
			if (alg === "none" || alg === "") {
				addNotice("Peringatan kritis: alg='none' menonaktifkan verifikasi tanda tangan!", "danger");
			} else {
				addNotice(`Algoritma header: ${String(headerObj.alg)} (pastikan server memvalidasi signature & whitelist algoritma).`, "ok");
			}

			if (typeof payloadObj.exp === "number") {
				const expMs = payloadObj.exp * 1000;
				const dateStr = new Date(expMs).toLocaleString("id-ID");
				if (expMs < Date.now()) {
					addNotice(`Token sudah kedaluwarsa pada ${dateStr}.`, "warn");
				} else {
					addNotice(`Token berlaku sampai ${dateStr}.`, "ok");
				}
			} else {
				addNotice("Claim exp (kedaluwarsa) tidak ditemukan. Token tanpa batas waktu berisiko jika bocor.", "warn");
			}

			if (!parts[2]) {
				addNotice("Segmen signature kosong.", "danger");
			}

			jwtWarnings.replaceChildren(...notices);
		} catch {
			jwtHeaderOut.textContent = "Gagal mendekode Base64URL / JSON header.";
			jwtPayloadOut.textContent = "Gagal mendekode Base64URL / JSON payload.";
			const li = document.createElement("li");
			li.className = "alert-item danger";
			li.textContent = "Token tidak dapat diparsing.";
			jwtWarnings.replaceChildren(li);
		}
	};

	const loadSampleJwt = (): void => {
		if (!jwtInput) return;
		const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" })).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
		const exp = Math.floor(Date.now() / 1000) + 3600;
		const payload = btoa(JSON.stringify({ sub: "20240810001", email: "20240810001@uniku.ac.id", role: "student", iss: "https://apps.uniku.ac.id", exp })).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
		jwtInput.value = `${header}.${payload}.contoh_signature_tidak_valid_hanya_demo`;
		inspectJwt();
	};

	jwtInput?.addEventListener("input", inspectJwt);
	jwtSampleBtn?.addEventListener("click", loadSampleJwt);

	// SHA-256 & HMAC-SHA256
	const hmacPayload = document.getElementById("hmac-payload") as HTMLTextAreaElement | null;
	const hmacSecret = document.getElementById("hmac-secret") as HTMLInputElement | null;
	const shaOut = document.getElementById("sha256-out");
	const hmacOut = document.getElementById("hmac-out");

	const computeHashes = async (): Promise<void> => {
		if (!hmacPayload || !hmacSecret || !shaOut || !hmacOut) return;
		const enc = new TextEncoder();
		const data = enc.encode(hmacPayload.value);

		const digest = await crypto.subtle.digest("SHA-256", data);
		shaOut.textContent = bytesToHex(new Uint8Array(digest));

		const secretText = hmacSecret.value;
		if (!secretText) {
			hmacOut.textContent = "Masukkan secret key untuk menghitung X-Hub-Signature-256.";
			return;
		}
		const key = await crypto.subtle.importKey(
			"raw",
			enc.encode(secretText),
			{ name: "HMAC", hash: "SHA-256" },
			false,
			["sign"]
		);
		const sig = await crypto.subtle.sign("HMAC", key, data);
		hmacOut.textContent = `sha256=${bytesToHex(new Uint8Array(sig))}`;
	};

	hmacPayload?.addEventListener("input", () => void computeHashes());
	hmacSecret?.addEventListener("input", () => void computeHashes());
	void computeHashes();
}

function initWorkbench(): void {
	initHeadersGenerator();
	initScorecardSimulator();
	initSecretTools();
	initCryptoInspector();
}

if (document.readyState === "loading") {
	document.addEventListener("DOMContentLoaded", initWorkbench);
} else {
	initWorkbench();
}
