const notionService = require('./services/notionService');
const aiService = require('./services/aiService');
const playwrightRunner = require('./services/playwrightRunner');

async function main() {
    console.log('Starting automation runner...');

    try {
        // 1. Fetch pending test cases from Notion
        const testCases = await notionService.fetchTestCases();
        console.log(`Found ${testCases.length} test cases.`);

        for (const testCase of testCases) {
            console.log(`Processing test case: ${testCase.title}`);

            try {
                // 2. Convert steps to Playwright actions using Gemini
                console.log('Generating Playwright actions...');

                // Attempt to extract a starting URL from the steps to fetch context
                let pageContext = null;
                const urlMatch = testCase.steps.match(/https?:\/\/[^\s]+/);
                if (urlMatch) {
                    const url = urlMatch[0];
                    pageContext = await playwrightRunner.getPageContext(url);
                }

                const actions = await aiService.generatePlaywrightActions(testCase.steps, pageContext);
                
                // Update Notion with generated actions (optional, but good for visibility)
                await notionService.updatePlaywrightActions(testCase.id, actions);

                // 3. Execute actions using Playwright
                console.log('Executing test...');
                const result = await playwrightRunner.executeTest(actions);

                // 4. Update Notion with results
                console.log('Updating Notion with results...');
                await notionService.updateTestCaseResult(
                    testCase.id,
                    result.status,
                    result.logs,
                    result.stepsResults,
                    result.screenshots,
                    result.video || null
                );

                console.log(`Test case ${testCase.title} completed with status: ${result.status}`);

            } catch (error) {
                console.error(`Error processing test case ${testCase.title}:`, error);
                await notionService.updateTestCaseResult(
                    testCase.id,
                        'Error',
                        `System Error: ${error.message}`,
                        [], // stepsResults
                        [], // screenshots
                        null // video
                );
            }
        }

        console.log('All test cases processed.');

    } catch (error) {
        console.error('Fatal error in main loop:', error);
        process.exit(1);
    }
}

// Run main function
if (require.main === module) {
    main();
}

module.exports = main;
