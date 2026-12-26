// Responsive site navigation following Modern Web Guidance (single nav tree, native popover, ResizeObserver).
function initResponsiveNavbar() {
	const header = document.querySelector(".site-header");
	const inner = header?.querySelector(".header-inner");
	const menu = document.getElementById("site-menu");
	if (!header || !inner || !menu) return;

	let lastHeaderWidth = 0;
	let isWide = false;

	const syncLayout = (forceMeasure = false) => {
		const width = header.getBoundingClientRect().width;
		if (!forceMeasure && !isWide && width <= lastHeaderWidth) {
			return;
		}
		lastHeaderWidth = width;

		const menuWasOpen =
			typeof menu.matches === "function" && menu.matches(":popover-open");
		header.classList.add("is-measuring");
		header.classList.add("is-wide");
		menu.removeAttribute("popover");

		const wide = inner.scrollWidth <= inner.clientWidth;
		isWide = wide;

		if (wide) {
			header.classList.add("is-wide");
			menu.removeAttribute("popover");
		} else {
			header.classList.remove("is-wide");
			menu.setAttribute("popover", "auto");
			if (menuWasOpen && typeof menu.showPopover === "function") {
				try {
					menu.showPopover();
				} catch {
					// Browser declined reopening during resize.
				}
			}
		}

		requestAnimationFrame(() => header.classList.remove("is-measuring"));
	};

	const observer = new ResizeObserver(() => syncLayout(false));
	observer.observe(header);
	observer.observe(menu);
	syncLayout(true);
}

if (document.readyState === "loading") {
	document.addEventListener("DOMContentLoaded", initResponsiveNavbar);
} else {
	initResponsiveNavbar();
}
