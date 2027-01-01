import { expect, test, type Page } from "@playwright/test";

const PAGE_LINES = [
  "Nia pushed the gate and stepped",
  "into the garden. It was quiet.",
  "Something extraordinary was",
  "growing behind the old shed.",
  "The leaves were wide enough to",
  "sleep on, and they curled when",
  "she came near. She could not",
  "explain it, although she tried.",
  "It was a dangerous plant.",
  "The peninsula was quiet.",
];

/** Stand in for the camera with a clearly printed page. */
async function showPrintedPage(page: Page) {
  await page.addInitScript((lines: string[]) => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1500;
      canvas.height = 2000;
      const context = canvas.getContext("2d")!;
      const draw = () => {
        context.fillStyle = "#f7f3ea";
        context.fillRect(0, 0, 1500, 2000);
        context.fillStyle = "#222";
        context.font = "58px Georgia, serif";
        lines.forEach((line, index) => context.fillText(line, 170, 400 + index * 160));
      };
      draw();
      window.setInterval(draw, 100);
      return canvas.captureStream(10);
    };
  }, PAGE_LINES);
}

async function takePhoto(page: Page) {
  await page.goto("/read");
  await page.getByRole("button", { name: "Open camera" }).click();
  await expect.poll(() => page.locator("video").evaluate((video: HTMLVideoElement) => video.videoWidth)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Take a look" }).click();
}

for (const sideways of [false, true]) test(`help for a tapped word appears on screen without covering the word${sideways ? " on a sideways phone" : ""}`, async ({ page, baseURL }, testInfo) => {
  if (sideways) {
    test.skip(testInfo.project.name !== "mobile-chromium", "Only phones are used this way.");
    await page.setViewportSize({ width: 844, height: 390 });
  }

  const outside: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith("http") && url.origin !== new URL(baseURL!).origin) outside.push(url.href);
  });

  await showPrintedPage(page);
  await takePhoto(page);

  const sheet = page.locator(".word-sheet");
  for (const name of ["extraordinary", "dangerous"]) {
    const word = page.getByRole("button", { name: new RegExp(`^Choose ${name}`, "i") });
    await expect(word).toBeVisible({ timeout: 45_000 });
    await word.click();

    const heading = sheet.getByRole("heading", { name });
    await expect(heading).toBeInViewport({ ratio: 1 });
    await expect(sheet.getByRole("button", { name: "Say it" })).toBeInViewport({ ratio: 1 });
    await expect(sheet.getByRole("button", { name: "Got it" })).toBeInViewport({ ratio: 1 });

    // The word stays on one line and inside the sheet.
    expect(await heading.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const text = range.getBoundingClientRect();
      const box = element.parentElement!.getBoundingClientRect();
      return text.height < parseFloat(getComputedStyle(element).fontSize) * 1.6 && text.right <= box.right + 1;
    })).toBe(true);

    // The word on the page is still in view, clear of the sheet.
    await expect.poll(async () => {
      const [wordBox, sheetBox] = [await word.boundingBox(), await sheet.boundingBox()];
      if (!wordBox || !sheetBox) return false;
      const overlaps = wordBox.x < sheetBox.x + sheetBox.width && wordBox.x + wordBox.width > sheetBox.x
        && wordBox.y < sheetBox.y + sheetBox.height && wordBox.y + wordBox.height > sheetBox.y;
      return wordBox.y >= 0 && wordBox.y + wordBox.height <= page.viewportSize()!.height && !overlaps;
    }).toBe(true);
    await sheet.getByRole("button", { name: "Got it" }).click();
    await expect(sheet).toHaveCount(0);
  }

  expect(outside).toEqual([]);
});

test("Buddy does not blame the photo when its reading files cannot load", async ({ page }) => {
  await showPrintedPage(page);
  await page.route("**/ocr/**", (route) => route.abort());
  await takePhoto(page);

  await expect(page.getByText("Your photo is fine.")).toBeVisible({ timeout: 15_000 });
  await page.unroute("**/ocr/**");
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Choose extraordinary/i })).toBeVisible({ timeout: 45_000 });
});

test("the sheet opens from the sample word and closes with Escape", async ({ page }) => {
  await page.goto("/read");
  await page.getByRole("button", { name: /Try “extraordinary”/ }).click();

  const sheet = page.locator(".word-sheet");
  await expect(sheet).toBeFocused();
  await sheet.getByRole("button", { name: "Let's work it out" }).click();
  await expect(sheet.locator(".word-chunk")).toHaveText(["extra", "ordinary"]);
  await sheet.getByRole("button", { name: "Tell me", exact: true }).click();
  await expect(sheet.getByText("Very unusual, special, or surprising.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
});

test("Home only offers things that work", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Help me with something/ })).toHaveCount(0);
  await page.goto("/help");
  await expect(page).toHaveURL(/\/$/);
});

test("a word on the page gets its story meaning and a clue that fits it", async ({ page }) => {
  await showPrintedPage(page);
  await takePhoto(page);

  const word = page.getByRole("button", { name: /^Choose leaves/i });
  await expect(word).toBeVisible({ timeout: 45_000 });
  await word.click();

  const sheet = page.locator(".word-sheet");
  await sheet.getByRole("button", { name: "Give me a clue" }).click();
  await expect(sheet.getByText("It means more than one ‘leaf’.")).toBeInViewport();
  await sheet.getByRole("button", { name: "Tell me" }).click();
  await expect(sheet.getByText("A flat, usually green part of a plant or tree.")).toBeInViewport();
});

test("Buddy says so when it has no child-friendly meaning, and still gives a clue", async ({ page }) => {
  await showPrintedPage(page);
  await takePhoto(page);

  const word = page.getByRole("button", { name: /^Choose peninsula/i });
  await expect(word).toBeVisible({ timeout: 45_000 });
  await word.click();

  const sheet = page.locator(".word-sheet");
  await expect(sheet.getByRole("button", { name: "Say it" })).toBeInViewport();
  await sheet.getByRole("button", { name: "Give me a clue" }).click();
  await expect(sheet.getByText("It has four beats.")).toBeInViewport();
  await sheet.getByRole("button", { name: "Tell me" }).click();
  await expect(sheet.getByText("I don’t have a good meaning for this one yet.")).toBeInViewport();
});
