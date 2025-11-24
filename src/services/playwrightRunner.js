const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { PLAYWRIGHT_HEADLESS } = process.env;
const { VIDEO_POST_DELAY_MS, MAX_PLAYWRIGHT_ACTION_ATTEMPTS } = require('../config/env');
const r2Service = require('./r2Service');

class PlaywrightRunner {
    async getPageContext(url) {
        console.log(`Fetching page context for: ${url}`);
        const headless = PLAYWRIGHT_HEADLESS !== 'false';
        const browser = await chromium.launch({ headless });
        try {
            const page = await browser.newPage();
            await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
            
            // Extract simplified DOM for better selector generation
            // We prioritize attributes that help with Playwright selectors: id, name, placeholder, text, class
            const elements = await page.evaluate(() => {
                function getSafeText(el) {
                    // Get direct text content or innerText, truncated
                    return el.innerText ? el.innerText.trim().slice(0, 50).replace(/\s+/g, ' ') : '';
                }

                const interestingTags = ['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA', 'LABEL'];
                const results = [];
                
                // Helper to check visibility
                const isVisible = (el) => {
                    const style = window.getComputedStyle(el);
                    return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
                };

                document.querySelectorAll('*').forEach(el => {
                    if (!isVisible(el)) return;

                    const tag = el.tagName;
                    const isInteresting = interestingTags.includes(tag) || 
                                          el.getAttribute('role') === 'button' || 
                                          (el.getAttribute('type') === 'submit');

                    if (isInteresting) {
                        const info = {
                            tag: tag.toLowerCase(),
                            text: getSafeText(el) || undefined,
                            id: el.id || undefined,
                            name: el.name || undefined,
                            placeholder: el.placeholder || undefined,
                            class: el.className && typeof el.className === 'string' ? el.className : undefined,
                            type: el.type || undefined,
                            'aria-label': el.getAttribute('aria-label') || undefined
                        };
                        
                        // Remove undefined keys to save tokens
                        Object.keys(info).forEach(key => info[key] === undefined && delete info[key]);
                        
                        // Only add if it has some identifying feature
                        if (Object.keys(info).length > 1) {
                            results.push(info);
                        }
                    }
                });
                return results;
            });
            
            return JSON.stringify(elements, null, 2);
        } catch (error) {
            console.warn(`Failed to fetch page context: ${error.message}`);
            return null;
        } finally {
            await browser.close();
        }
    }

    async executeTest(actions) {
        const headless = PLAYWRIGHT_HEADLESS !== 'false';
        const browser = await chromium.launch({ headless });

        const artifactsDir = path.resolve(process.cwd(), 'artifacts');
        if (!fs.existsSync(artifactsDir)) fs.mkdirSync(artifactsDir, { recursive: true });

        // Enable video recording in the context; Playwright will write files to artifactsDir
        const context = await browser.newContext({ recordVideo: { dir: artifactsDir, size: { width: 1280, height: 720 } } });
        const page = await context.newPage();

        const logs = [];
        const screenshots = [];
        const stepsResults = [];
        let status = 'Pass';

        let videoLink = null;
        let uploadedScreenshotLinks = [];

        const log = (message) => {
            console.log(message);
            logs.push(message);
        };

        const defaultTimeout = 10000; // ms
        const maxActionAttempts = MAX_PLAYWRIGHT_ACTION_ATTEMPTS;

        const saveScreenshot = async (page, name) => {
            try {
                const filename = `${Date.now()}-${name.replace(/[^a-z0-9.-]/gi, '_')}.png`;
                const full = path.join(artifactsDir, filename);
                await page.screenshot({ path: full, fullPage: true });
                screenshots.push(full);
                return full;
            } catch (e) {
                log(`Failed to save screenshot: ${e.message}`);
                return null;
            }
        };

        try {
            for (let i = 0; i < actions.length; i++) {
                const step = actions[i];
                const stepDescription = `Step ${i + 1}: Executing ${step.action} on ${step.selector || step.url || ''}`;
                log(stepDescription);

                try {
                    switch (step.action) {
                        case 'goto':
                            await page.goto(step.url, { timeout: 30000, waitUntil: 'domcontentloaded' });
                            break;

                        case 'fill': {
                            const selector = step.selector;
                            let attempt = 0;
                            while (attempt < maxActionAttempts) {
                                attempt += 1;
                                try {
                                    await page.waitForSelector(selector, { state: 'visible', timeout: defaultTimeout });
                                    await page.fill(selector, step.value, { timeout: defaultTimeout });
                                    break;
                                } catch (err) {
                                    if (attempt >= maxActionAttempts) throw err;
                                    log(`fill retry ${attempt}/${maxActionAttempts} for ${selector}`);
                                    await page.waitForTimeout(500 * attempt);
                                }
                            }
                            break;
                        }

                        case 'click': {
                            const selector = step.selector;
                            let attempt = 0;
                            let clicked = false;
                            while (attempt < maxActionAttempts && !clicked) {
                                attempt += 1;
                                try {
                                    const locator = page.locator(selector);
                                    await locator.waitFor({ state: 'visible', timeout: defaultTimeout });
                                    await locator.click({ timeout: defaultTimeout });
                                    clicked = true;
                                } catch (err) {
                                    log(`click attempt ${attempt}/${maxActionAttempts} failed for ${selector}: ${err.message}`);
                                    if (attempt >= maxActionAttempts) {
                                        const shot = await saveScreenshot(page, `step-${i + 1}-failure`);
                                        log(`Saved screenshot: ${shot}`);
                                        throw err;
                                    }
                                    // small backoff before retry
                                    await page.waitForTimeout(500 * attempt);
                                }
                            }
                            break;
                        }

                        case 'press': {
                            const selector = step.selector;
                            await page.waitForSelector(selector, { state: 'visible', timeout: defaultTimeout });
                            await page.press(selector, step.key, { timeout: defaultTimeout });
                            break;
                        }

                        case 'assertVisible':
                            await page.waitForSelector(step.selector, { state: 'visible', timeout: defaultTimeout });
                            break;

                        case 'assertText':
                            await page.waitForSelector(step.selector, { state: 'visible', timeout: defaultTimeout });
                            // Basic assert: check includes (not using jest expect here)
                            const text = await page.locator(step.selector).innerText();
                            if (!text || !text.includes(step.text)) {
                                throw new Error(`Assertion failed: selector ${step.selector} text does not include '${step.text}'. Actual: '${text}'`);
                            }
                            break;

                        default:
                            log(`Warning: Unknown action ${step.action}`);
                    }
                    stepsResults.push({ description: stepDescription, status: 'Pass' });
                } catch (stepError) {
                    status = 'Fail';
                    log(`Error in step ${i + 1}: ${stepError.message}`);
                    stepsResults.push({ description: stepDescription, status: 'Fail', error: stepError.message });
                    const shot = await saveScreenshot(page, `step-${i + 1}-error`);
                    throw stepError; // Stop execution on failure
                }
            }
        } catch (error) {
            status = 'Fail';
            log(`Test failed: ${error.message}`);
        } finally {
            // Wait a short period to ensure video is flushed/written
            try {
                await page.waitForTimeout(VIDEO_POST_DELAY_MS || 1500);
            } catch (e) {
                // ignore
            }

            // Attempt to get video path for the page (if recorded)
            let videoPath = null;
            try {
                const video = page.video && page.video();
                if (video && typeof video.path === 'function') {
                    videoPath = await video.path();
                }
            } catch (e) {
                // ignore
            }

            await browser.close();

            // Upload screenshots to Cloudflare R2
            for (const shot of screenshots) {
                try {
                    const link = await r2Service.uploadFile(shot, 'screenshot');
                    if (link) uploadedScreenshotLinks.push(link);
                } catch (e) {
                    log(`Failed to upload screenshot to R2: ${e.message}`);
                }
            }
            // Upload video to Cloudflare R2
            if (videoPath) {
                try {
                    videoLink = await r2Service.uploadFile(videoPath, 'video');
                } catch (e) {
                    log(`Video upload to R2 failed: ${e.message}`);
                }
            }
        }

        return {
            status,
            logs: logs.join('\n'),
            stepsResults,
            screenshots: uploadedScreenshotLinks,
            video: videoLink
        };
    }
}

module.exports = new PlaywrightRunner();
