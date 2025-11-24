const { Client } = require('@notionhq/client');
const { NOTION_API_KEY, NOTION_DATABASE_ID } = require('../config/env');

class NotionService {
    constructor() {
        this.notion = new Client({ auth: NOTION_API_KEY });
        this.databaseId = NOTION_DATABASE_ID;
    }

    async fetchTestCases() {
        try {
            const response = await this.notion.databases.query({
                database_id: this.databaseId,
                // filter: {
                //     property: 'Status',
                //     select: {
                //         is_empty: true // Or specific status like 'Pending' if you prefer -- select: { does_not_equal: "Passed" },
                //     }
                // }
            });

            return response.results.map(page => {
                const stepsProperty = page.properties.Steps;
                const steps = stepsProperty.rich_text.map(t => t.plain_text).join('');
                
                return {
                    id: page.id,
                    title: page.properties.Name.title[0]?.plain_text || 'Untitled',
                    steps: steps
                };
            });
        } catch (error) {
            console.error('Error fetching test cases from Notion:', error);
            throw error;
        }
    }

    async updateTestCaseResult(pageId, status, logs, stepsResults = [], screenshots = [], videoLink = null) {
        try {
            let logContent = [];

            if (stepsResults && stepsResults.length > 0) {
                // Format steps with colors
                stepsResults.forEach(step => {
                    logContent.push({
                        text: { content: step.description + ' ' }
                    });
                    
                    if (step.status === 'Pass') {
                        logContent.push({
                            text: { content: '✅ Pass\n' },
                            annotations: { color: 'green' }
                        });
                    } else {
                        logContent.push({
                            text: { content: '❌ Fail\n' },
                            annotations: { color: 'red' }
                        });
                        if (step.error) {
                             logContent.push({
                                text: { content: `   Error: ${step.error}\n` },
                                annotations: { color: 'red' }
                            });
                        }
                    }
                });
            } else {
                // Fallback to raw logs if no structured steps
                 logContent = [
                    {
                        text: {
                            content: logs.substring(0, 2000)
                        }
                    }
                ];
            }

            const properties = {
                Status: {
                    select: {
                        name: status
                    }
                },
                Logs: {
                    rich_text: logContent
                },
                'Last Run': {
                    date: {
                        start: new Date().toISOString()
                    }
                }
            };
            // Handle screenshots if provided
            if (screenshots && screenshots.length > 0) {
                properties.Screenshot = {
                    files: screenshots.map((url, i) => ({
                        type: 'external',
                        name: `Screenshot ${i + 1}`,
                        external: { url }
                    }))
                }
            }

            // Handle video if provided
            if (videoLink) {
                properties.Video = {
                    files: [
                        {
                            type: 'external',
                            name: 'Test Video',
                            external: { url: videoLink }
                        }
                    ]
                }
            }

            await this.notion.pages.update({
                page_id: pageId,
                properties: properties
            });
            console.log(`Updated Notion page ${pageId} with status ${status}`);
        } catch (error) {
            console.error(`Error updating Notion page ${pageId}:`, error);
            throw error;
        }
    }
    
    async updatePlaywrightActions(pageId, actions) {
         try {
            await this.notion.pages.update({
                page_id: pageId,
                properties: {
                    'Playwright Actions': {
                        rich_text: [
                            {
                                text: {
                                    content: JSON.stringify(actions, null, 2)
                                }
                            }
                        ]
                    }
                }
            });
        } catch (error) {
            console.error(`Error updating Playwright Actions for page ${pageId}:`, error);
            throw error;
        }
    }
}

module.exports = new NotionService();
