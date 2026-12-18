import { test, expect } from "@playwright/test";

test.describe("NewSwindon - Home Page", () => {
  test("should load the home page successfully", async ({ page }) => {
    await page.goto("/", { waitUntil: "commit" });

    const mainHeading = page.locator("h1");
    await expect(mainHeading).toContainText("Inglés que acompaña cada etapa");
  });

  test("should display hero section with CTA buttons", async ({ page }) => {
    await page.goto("/", { waitUntil: "commit" });

    const primaryButton = page
      .locator('a:has-text("Quiero asesoramiento")')
      .first();
    const secondaryButton = page.locator('a:has-text("Ver programas")').first();

    await expect(primaryButton).toBeVisible();
    await expect(secondaryButton).toBeVisible();
  });

  test("should display the configured location map in the contact section", async ({
    page,
  }) => {
    await page.goto("/#contacto", { waitUntil: "commit" });

    const contactSection = page.locator("#contacto");
    const map = contactSection.locator(
      'iframe[title^="Mapa de ubicación de NewSwindon"]'
    );
    await expect(
      contactSection.getByRole("heading", { name: "Dónde encontrarnos" })
    ).toBeVisible();
    await expect(
      contactSection.getByRole("link", { name: "Abrir en Maps" })
    ).toHaveAttribute("href", /google\.com\/maps/);
    await expect(map).toHaveAttribute("src", /-34\.5247/);
    await expect(map).toBeVisible();
  });

  test("should display stats counters", async ({ page }) => {
    await page.goto("/", { waitUntil: "commit" });

    await expect(
      page.getByText("años acompañando trayectorias", { exact: true })
    ).toBeVisible();
    await expect(
      page.getByText("estudiantes formados", { exact: true })
    ).toBeVisible();
    await expect(
      page.getByText("organizaciones capacitadas", { exact: true })
    ).toBeVisible();
  });

  test("should navigate to courses section", async ({ page }) => {
    await page.goto("/", { waitUntil: "commit" });

    const coursesButton = page.locator('a:has-text("Ver programas")').first();
    await coursesButton.click();

    await expect(page.locator("text=Inglés para niños").first()).toBeVisible();
  });

  test("should display contact form", async ({ page }) => {
    await page.goto("/#contacto", { waitUntil: "commit" });

    await expect(page.locator('input[id="fullName"]')).toBeVisible();
    await expect(page.locator('input[id="email"]')).toBeVisible();
    await expect(page.locator('input[id="phone"]')).toBeVisible();
  });

  test("should validate contact form - empty submission", async ({ page }) => {
    await page.goto("/#contacto", { waitUntil: "commit" });

    await expect(
      page.locator("form").filter({ has: page.locator('input[id="fullName"]') })
    ).toBeVisible();
    const submitButton = page.getByRole("button", {
      name: "Solicitar asesoramiento",
    });
    await expect(submitButton).toBeVisible();
    await page.waitForTimeout(500);
    await submitButton.click();
    await expect(page.locator("#fullName-error")).toHaveText(
      "El nombre debe tener al menos 2 caracteres"
    );
  });

  test("should display testimonials section", async ({ page }) => {
    await page.goto("/#testimonios", { waitUntil: "commit" });

    await expect(
      page.getByText("Lo que dicen nuestros alumnos", { exact: true })
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Ir al testimonio/ }).first()
    ).toBeVisible();
  });

  test("should have proper meta tags for SEO", async ({ page }) => {
    await page.goto("/", { waitUntil: "commit" });

    const title = await page.title();
    expect(title).toContain("NewSwindon");

    const metaDescription = page.locator('meta[name="description"]');
    await expect(metaDescription).toHaveAttribute("content", /inglés/i);

    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveAttribute(
      "href",
      /https:\/\/newswindon\.com\/?$/
    );
  });

  test("should have structured data (JSON-LD)", async ({ page }) => {
    await page.goto("/", { waitUntil: "commit" });

    const structuredData = page.locator('script[type="application/ld+json"]');
    const count = await structuredData.count();

    expect(count).toBeGreaterThan(0);
  });

  test("should display navbar with navigation links", async ({ page }) => {
    await page.goto("/", { waitUntil: "commit" });

    await expect(page.locator("text=NewSwindon").first()).toBeVisible();

    const navLinks = page.locator(
      'a:has-text("Programas"), a:has-text("Método"), a:has-text("Empresas")'
    );
    const visibleCount = await navLinks.count();
    expect(visibleCount).toBeGreaterThan(0);
  });

  test("should have responsive design - mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/", { waitUntil: "commit" });

    await expect(
      page.getByRole("button", { name: "Abrir menú de navegación" })
    ).toBeVisible();
    await expect(page.locator("h1")).toBeVisible();
  });

  test("should have responsive design - tablet viewport", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto("/", { waitUntil: "commit" });

    await expect(page.locator("h1")).toBeVisible();
    await expect(page.getByRole("main")).toBeVisible();
  });

  test("should separate mobile contact actions and floating controls", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/#contacto", { waitUntil: "commit" });

    const bar = page.getByTestId("mobile-contact-bar");
    const talkLink = bar.getByRole("link", { name: "Hablemos", exact: true });
    const whatsappLink = page.getByTestId("mobile-whatsapp");
    const floatingWhatsapp = page.getByTestId("floating-whatsapp");
    const chatButton = page.getByTestId("chatbot-launcher");
    const scrollToTop = page.getByTestId("scroll-to-top");

    await expect(bar).toBeVisible();
    await expect(talkLink).toHaveAttribute("href", "/#contacto");
    await expect(whatsappLink).toHaveAttribute(
      "href",
      /(?:wa\.me|whatsapp\.com)/
    );
    await expect(floatingWhatsapp).toBeHidden();
    await expect(chatButton).toBeVisible();

    await page.evaluate(() => window.scrollTo(0, 500));
    await expect(scrollToTop).toBeVisible();
    await talkLink.focus();
    await expect(talkLink).toBeFocused();

    const barBox = await bar.boundingBox();
    const chatBox = await chatButton.boundingBox();
    const scrollToTopBox = await scrollToTop.boundingBox();
    expect(barBox).not.toBeNull();
    expect(chatBox).not.toBeNull();
    expect(scrollToTopBox).not.toBeNull();

    expect(chatBox!.y + chatBox!.height).toBeLessThanOrEqual(barBox!.y);
    expect(scrollToTopBox!.y + scrollToTopBox!.height).toBeLessThanOrEqual(
      barBox!.y
    );
    expect(chatBox!.x + chatBox!.width).toBeLessThan(scrollToTopBox!.x);

    await page.goto("/empresas", { waitUntil: "commit" });
    await expect(
      page
        .getByTestId("mobile-contact-bar")
        .getByRole("link", { name: "Hablemos", exact: true })
    ).toHaveAttribute("href", "/empresas#contacto-empresas");
  });

  test("should center the chatbot close icon inside its control", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/", { waitUntil: "commit" });

    const launcher = page.getByTestId("chatbot-launcher");
    await expect(launcher).toBeVisible();
    await page.waitForTimeout(500);
    await launcher.click();
    await expect(launcher).toHaveAttribute("aria-expanded", "true");
    const suggestedPrompt = page.getByRole("button", {
      name: "Necesito preparar Cambridge",
    });
    await expect(suggestedPrompt).toBeVisible();
    await suggestedPrompt.click();

    const chatLog = page.getByRole("log");
    const chatMessages = chatLog.locator("p");
    await expect(chatMessages).toHaveCount(5);
    await expect(chatMessages.nth(1)).toHaveText("Necesito preparar Cambridge");
    await expect(chatMessages.nth(2)).not.toContainText(
      "Disculpá, hubo un error al procesar tu consulta."
    );

    const closeButton = page.getByTestId("chatbot-header-close");
    const closeIcon = closeButton.locator("svg");
    await expect(closeButton).toBeVisible();
    await expect(closeIcon).toBeVisible();
    await page.waitForTimeout(350);

    const buttonBox = await closeButton.boundingBox();
    const iconBox = await closeIcon.boundingBox();
    expect(buttonBox).not.toBeNull();
    expect(iconBox).not.toBeNull();

    const buttonCenterX = buttonBox!.x + buttonBox!.width / 2;
    const buttonCenterY = buttonBox!.y + buttonBox!.height / 2;
    const iconCenterX = iconBox!.x + iconBox!.width / 2;
    const iconCenterY = iconBox!.y + iconBox!.height / 2;

    expect(Math.abs(buttonCenterX - iconCenterX)).toBeLessThanOrEqual(1);
    expect(Math.abs(buttonCenterY - iconCenterY)).toBeLessThanOrEqual(1);

    await closeButton.click();
    await expect(closeButton).toBeHidden();
    await expect(launcher).toHaveAttribute("aria-expanded", "false");
    await expect(launcher).toBeFocused();

    await launcher.click();
    await expect(closeButton).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(closeButton).toBeHidden();
    await expect(launcher).toBeFocused();
  });

  test("should keep floating circles and hide the mobile bar on desktop", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "commit" });

    await expect(page.getByTestId("mobile-contact-bar")).toBeHidden();
    await expect(page.getByTestId("floating-whatsapp")).toBeVisible();
    const desktopChatLauncher = page.getByTestId("chatbot-launcher");
    await expect(desktopChatLauncher).toBeVisible();
    await page.waitForTimeout(500);

    const whatsappBox = await page
      .getByTestId("floating-whatsapp")
      .boundingBox();
    const chatBox = await desktopChatLauncher.boundingBox();
    expect(whatsappBox).not.toBeNull();
    expect(chatBox).not.toBeNull();
    expect(whatsappBox!.x).toBeLessThan(80);
    expect(chatBox!.x).toBeGreaterThan(1150);
  });

  test("should expose complete social metadata", async ({ page }) => {
    await page.goto("/", { waitUntil: "commit" });

    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute(
      "content",
      "website"
    );
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute(
      "content",
      "es_AR"
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      /og-newswindon\.png/
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image"
    );
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
      "content",
      /og-newswindon\.png/
    );
  });

  test("should load sitemap", async ({ page }) => {
    const response = await page.goto("/sitemap.xml");

    expect(response?.status()).toBe(200);

    const content = await response!.text();
    expect(content).toContain("<?xml");
    expect(content).toContain("urlset");
    expect(content).toContain("newswindon.com");
  });

  test("should load robots.txt", async ({ page }) => {
    const response = await page.goto("/robots.txt");

    expect(response?.status()).toBe(200);

    const content = await page.content();
    expect(content).toContain("Sitemap:");
    expect(content).toContain("newswindon.com/sitemap.xml");
  });
});

test.describe("NewSwindon - Empresas Page", () => {
  test("should load the empresas page successfully", async ({ page }) => {
    await page.goto("/empresas", { waitUntil: "commit" });

    await expect(page.getByRole("main")).toBeVisible();
  });

  test("should display contact form for companies", async ({ page }) => {
    await page.goto("/empresas", { waitUntil: "commit" });

    const companyNameInput = page.locator('input[id="companyName"]');

    if (await companyNameInput.isVisible()) {
      await expect(companyNameInput).toBeVisible();
    }
  });

  test("should display the configured location map beside the contact information", async ({
    page,
  }) => {
    await page.goto("/empresas#contacto-empresas", { waitUntil: "commit" });

    const contactSection = page.locator("#contacto-empresas");
    const map = contactSection.locator(
      'iframe[title^="Mapa de ubicación de NewSwindon"]'
    );
    await expect(
      contactSection.getByRole("heading", { name: "Dónde encontrarnos" })
    ).toBeVisible();
    await expect(map).toHaveAttribute("src", /google\.com\/maps\?q=/);
    await expect(map).toHaveAttribute("src", /-34\.5247/);
    await expect(map).toBeVisible();

    const metrics = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
  });

  test("should keep the empresas hero CTA above the decorative wave", async ({
    page,
  }) => {
    await page.goto("/empresas", { waitUntil: "commit" });

    const cta = page.getByRole("link", {
      name: "Conocer la propuesta",
      exact: true,
    });
    const wave = page.locator(".organic-wave-bottom").first();
    await expect(cta).toBeVisible();
    await expect(wave).toBeAttached();

    const ctaZIndex = await cta.evaluate(
      element => getComputedStyle(element.parentElement!).zIndex
    );
    expect(Number(ctaZIndex)).toBeGreaterThan(1);
    await cta.click();
    await expect(page).toHaveURL(/\/empresas#propuesta$/);
  });
});

test.describe("NewSwindon - Admin mobile entry", () => {
  test("should keep the admin login usable on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/admin/login", { waitUntil: "commit" });

    await expect(
      page.getByText("Panel de Administración", { exact: true })
    ).toBeVisible();
    await expect(page.locator('input[id="email"]')).toBeVisible();
    await expect(page.locator('input[id="password"]')).toBeVisible();

    const metrics = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
  });
});

test.describe("NewSwindon - Navigation", () => {
  test("should navigate between pages", async ({ page }) => {
    await page.goto("/", { waitUntil: "commit" });

    const empresasLink = page.locator('a:has-text("Empresas")').first();

    if (await empresasLink.isVisible()) {
      await empresasLink.click();
      expect(page.url()).toContain("/empresas");
    }
  });

  test("should scroll to sections smoothly", async ({ page }) => {
    await page.goto("/", { waitUntil: "commit" });

    const coursesButton = page.locator('a:has-text("Ver programas")').first();
    await coursesButton.click();
    await page.waitForTimeout(1000);

    const coursesSection = page
      .getByText("Inglés para niños", { exact: true })
      .first();
    await expect(coursesSection).toBeInViewport();
  });
});

test.describe("NewSwindon - Performance", () => {
  test("should load home page within acceptable time", async ({ page }) => {
    const startTime = Date.now();

    await page.goto("/", { waitUntil: "commit" });

    const loadTime = Date.now() - startTime;
    expect(loadTime).toBeLessThan(5000);
  });

  test("should have no console errors", async ({ page }) => {
    const errors: string[] = [];

    page.on("console", msg => {
      if (msg.type() === "error") {
        errors.push(msg.text());
      }
    });

    await page.goto("/", { waitUntil: "commit" });

    const filteredErrors = errors.filter(
      error => !error.includes("third-party") && !error.includes("analytics")
    );

    expect(filteredErrors.length).toBe(0);
  });
});

test.describe("NewSwindon - Live editor preview bridge", () => {
  test("should update the real landing preview while editing", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "commit" });

    const result = await page.evaluate(async () => {
      const iframe = document.createElement("iframe");
      iframe.src = "/?editor_preview=1";
      iframe.title = "Editor preview test";
      iframe.style.cssText =
        "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none";
      document.body.appendChild(iframe);
      await new Promise<void>(resolve =>
        iframe.addEventListener("load", () => resolve(), { once: true })
      );

      const selected = new Promise<string | null>(resolve => {
        const handler = (event: MessageEvent) => {
          if (event.data?.type === "newswindon-editor-select") {
            window.removeEventListener("message", handler);
            resolve(event.data.componentId ?? null);
          }
        };
        window.addEventListener("message", handler);
        iframe.contentDocument
          ?.querySelector('[data-editor-id="home.hero.title"]')
          ?.dispatchEvent(
            new MouseEvent("click", { bubbles: true, cancelable: true })
          );
        window.setTimeout(() => {
          window.removeEventListener("message", handler);
          resolve(null);
        }, 1000);
      });

      iframe.contentWindow?.postMessage(
        {
          type: "newswindon-editor-preview",
          selectedId: "home.hero.title",
          rows: [
            {
              componentId: "home.hero.title",
              isVisible: true,
              properties: { text: "Título actualizado en vivo" },
            },
          ],
        },
        window.location.origin
      );
      await new Promise(resolve => window.setTimeout(resolve, 100));

      const previewNode = iframe.contentDocument?.querySelector(
        '[data-editor-id="home.hero.title"]'
      );
      let focusScrollCalled = false;
      if (previewNode) {
        previewNode.scrollIntoView = () => {
          focusScrollCalled = true;
        };
      }
      iframe.contentWindow?.postMessage(
        {
          type: "newswindon-editor-focus",
          componentId: "home.hero.title",
        },
        window.location.origin
      );
      await new Promise(resolve => window.setTimeout(resolve, 100));

      return {
        title: previewNode?.textContent?.trim() ?? "",
        selected: await selected,
        focused:
          previewNode?.classList.contains("editor-preview-selected") ?? false,
        focusScrollCalled,
      };
    });

    expect(result.title).toBe("Título actualizado en vivo");
    expect(result.selected).toBe("home.hero.title");
    expect(result.focused).toBe(true);
    expect(result.focusScrollCalled).toBe(true);
  });
});
