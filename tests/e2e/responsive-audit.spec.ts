import { expect, test } from "@playwright/test";

const viewports = [
  { name: "iphone-se", width: 320, height: 568 },
  { name: "android-compact", width: 360, height: 800 },
  { name: "iphone-legacy", width: 375, height: 667 },
  { name: "iphone-12", width: 390, height: 844 },
  { name: "android-large", width: 412, height: 915 },
  { name: "iphone-pro-max", width: 430, height: 932 },
  { name: "mobile-landscape", width: 667, height: 375 },
  { name: "tablet-portrait", width: 767, height: 1024 },
  { name: "tablet-breakpoint", width: 768, height: 1024 },
  { name: "tablet-landscape", width: 1024, height: 768 },
  { name: "desktop", width: 1280, height: 800 },
  { name: "desktop-wide", width: 1440, height: 900 },
] as const;

const routes = ["/", "/empresas"] as const;

const overlaps = (
  first: { x: number; y: number; width: number; height: number },
  second: { x: number; y: number; width: number; height: number }
) =>
  first.x < second.x + second.width &&
  first.x + first.width > second.x &&
  first.y < second.y + second.height &&
  first.y + first.height > second.y;

for (const viewport of viewports) {
  for (const route of routes) {
    test(`${viewport.name} ${route} stays usable`, async ({ page }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await page.goto(route, { waitUntil: "commit" });
      await expect(page.getByRole("main")).toBeVisible();

      const mobile = viewport.width < 768;
      const bar = page.getByTestId("mobile-contact-bar");
      const floatingWhatsapp = page.getByTestId("floating-whatsapp");
      const chatButton = page.getByTestId("chatbot-launcher");

      if (mobile) {
        await expect(bar).toBeVisible();
        await expect(floatingWhatsapp).toBeHidden();
        await expect(chatButton).toBeVisible();

        const talkLink = bar.getByRole("link", {
          name: "Hablemos",
          exact: true,
        });
        await expect(talkLink).toHaveAttribute(
          "href",
          route === "/" ? "/#contacto" : "/empresas#contacto-empresas"
        );

        await page.evaluate(() =>
          window.scrollTo(0, document.body.scrollHeight)
        );
        const scrollToTop = page.getByTestId("scroll-to-top");
        await expect(scrollToTop).toBeVisible();

        const barBox = await bar.boundingBox();
        const chatBox = await chatButton.boundingBox();
        const scrollToTopBox = await scrollToTop.boundingBox();
        expect(barBox).not.toBeNull();
        expect(chatBox).not.toBeNull();
        expect(scrollToTopBox).not.toBeNull();
        expect(overlaps(barBox!, chatBox!)).toBe(false);
        expect(overlaps(barBox!, scrollToTopBox!)).toBe(false);
        expect(overlaps(chatBox!, scrollToTopBox!)).toBe(false);
      } else {
        await expect(bar).toBeHidden();
        await expect(floatingWhatsapp).toBeVisible();
        await expect(chatButton).toBeVisible();
      }

      const layout = await page.evaluate(() => {
        const width = document.documentElement.clientWidth;
        const bodyOffenders = [...document.querySelectorAll("body *")]
          .map(element => {
            const rect = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            let parent = element.parentElement;
            let hasClippingAncestor = false;
            while (parent && parent !== document.body) {
              const parentStyle = getComputedStyle(parent);
              if (
                ["hidden", "clip", "auto", "scroll"].includes(
                  parentStyle.overflowX
                )
              ) {
                hasClippingAncestor = true;
                break;
              }
              parent = parent.parentElement;
            }
            return {
              tag: element.tagName,
              className:
                typeof element.className === "string" ? element.className : "",
              left: Math.round(rect.left),
              right: Math.round(rect.right),
              width: Math.round(rect.width),
              position: style.position,
              hasClippingAncestor,
            };
          })
          .filter(
            element =>
              ["static", "relative"].includes(element.position) &&
              !element.hasClippingAncestor &&
              element.width > 0 &&
              (element.left < -1 || element.right > width + 1)
          )
          .slice(0, 8);
        return {
          width,
          documentScrollWidth: document.documentElement.scrollWidth,
          bodyScrollWidth: document.body.scrollWidth,
          bodyOffenders,
        };
      });

      expect(layout.documentScrollWidth).toBeLessThanOrEqual(layout.width + 1);
      expect(layout.bodyOffenders).toEqual([]);

      if (route === "/empresas") {
        await expect(
          page.getByRole("link", { name: "Conocer la propuesta", exact: true })
        ).toBeVisible();
      }
    });
  }
}
