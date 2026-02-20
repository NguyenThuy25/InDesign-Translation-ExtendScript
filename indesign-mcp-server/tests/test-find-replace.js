#!/usr/bin/env node

/**
 * Test Find and Replace Text Tool
 * Tests the find and replace text functionality
 */

import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const TEST_CONFIG = {
    serverPath: join(__dirname, '../index.js'),
    delay: 1000,
    timeout: 30000
};

function log(message, level = 'info') {
    const timestamp = new Date().toISOString();
    const emoji = {
        info: 'ℹ️',
        success: '✅',
        error: '❌',
        warning: '⚠️'
    }[level] || 'ℹ️';
    console.log(`${emoji} [${timestamp}] ${message}`);
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function sendRequest(serverProcess, method, params = {}) {
    return new Promise((resolve, reject) => {
        const request = {
            jsonrpc: '2.0',
            id: Date.now(),
            method: method,
            params: params
        };

        const requestStr = JSON.stringify(request) + '\n';
        serverProcess.stdin.write(requestStr);

        let responseData = '';
        const timeout = setTimeout(() => {
            reject(new Error('Request timeout'));
        }, TEST_CONFIG.timeout);

        const responseHandler = (data) => {
            responseData += data.toString();
            if (responseData.includes('\n')) {
                clearTimeout(timeout);
                serverProcess.stdout.removeListener('data', responseHandler);
                try {
                    const response = JSON.parse(responseData.trim());
                    resolve(response);
                } catch (error) {
                    reject(new Error(`Failed to parse response: ${error.message}`));
                }
            }
        };

        serverProcess.stdout.on('data', responseHandler);
    });
}

async function testTool(serverProcess, toolName, args = {}) {
    try {
        log(`Testing: ${toolName}`, 'info');

        const response = await sendRequest(serverProcess, 'tools/call', {
            name: toolName,
            arguments: args
        });

        if (response.error) {
            log(`${toolName}: ❌ Error - ${response.error.message}`, 'error');
            return false;
        }

        if (response.result && response.result.content && response.result.content[0]) {
            const content = response.result.content[0].text;

            // Check if the content indicates "No document open"
            if (content.includes('No document open') || content.includes('No documents are open')) {
                log(`${toolName}: ❌ Failed - No document open`, 'error');
                return false;
            }

            // Try to parse as JSON first
            let toolResult;
            try {
                toolResult = JSON.parse(content);
            } catch (parseError) {
                // If not JSON, treat as plain text
                toolResult = { success: true, result: content };
            }

            // Check for error indicators in the result
            const resultText = toolResult.result || content;
            if (resultText.includes('Error') && !resultText.includes('successfully')) {
                log(`${toolName}: ❌ Failed - ${resultText}`, 'error');
                return false;
            }

            log(`${toolName}: ✅ Success - ${resultText}`, 'success');
            return true;
        } else {
            log(`${toolName}: ❌ Failed - Invalid response structure`, 'error');
            return false;
        }

    } catch (error) {
        log(`${toolName}: ❌ Exception - ${error.message}`, 'error');
        return false;
    }
}

async function testFindReplaceText() {
    log('Starting Find and Replace Text Tool Test', 'info');

    const testResults = {
        total: 0,
        passed: 0,
        failed: 0,
        errors: []
    };

    let serverProcess;

    try {
        // Start the server
        serverProcess = spawn('node', [TEST_CONFIG.serverPath], {
            stdio: ['pipe', 'pipe', 'pipe']
        });

        await delay(2000); // Wait for server startup

        // Phase 1: Document Setup
        log('=== PHASE 1: Document Setup ===', 'info');

        // Create a test document
        const documentCreated = await testTool(serverProcess, 'create_document', {
            width: 612,
            height: 792,
            pages: 1,
            facingPages: false,
            marginTop: 20,
            marginBottom: 20,
            marginLeft: 20,
            marginRight: 20
        });

        if (!documentCreated) {
            log('❌ Document creation failed - cannot continue', 'error');
            return;
        }

        testResults.total++;
        testResults.passed++;
        await delay(TEST_CONFIG.delay);

        // Create text frames with test content
        const textFrame1 = await testTool(serverProcess, 'create_text_frame', {
            content: 'This is a test document. We will replace some words in this text.',
            x: 50,
            y: 50,
            width: 200,
            height: 100,
            fontSize: 12
        });

        testResults.total++;
        if (textFrame1) testResults.passed++; else testResults.failed++;
        await delay(TEST_CONFIG.delay);

        const textFrame2 = await testTool(serverProcess, 'create_text_frame', {
            content: 'Another test frame with different content. The word test appears multiple times in test documents.',
            x: 300,
            y: 50,
            width: 200,
            height: 100,
            fontSize: 12
        });

        testResults.total++;
        if (textFrame2) testResults.passed++; else testResults.failed++;
        await delay(TEST_CONFIG.delay);

        // Phase 2: Basic Find and Replace
        log('=== PHASE 2: Basic Find and Replace ===', 'info');

        // Test basic find and replace
        const basicReplace = await testTool(serverProcess, 'find_replace_text', {
            findText: 'test',
            replaceText: 'example',
            caseSensitive: false,
            wholeWord: false
        });

        testResults.total++;
        if (basicReplace) testResults.passed++; else testResults.failed++;
        await delay(TEST_CONFIG.delay);

        // Phase 3: Case Sensitive Replace
        log('=== PHASE 3: Case Sensitive Replace ===', 'info');

        // Add more text with mixed case
        const textFrame3 = await testTool(serverProcess, 'create_text_frame', {
            content: 'Test and TEST are different words when case sensitive.',
            x: 50,
            y: 200,
            width: 200,
            height: 50,
            fontSize: 12
        });

        testResults.total++;
        if (textFrame3) testResults.passed++; else testResults.failed++;
        await delay(TEST_CONFIG.delay);

        // Test case sensitive replace
        const caseSensitiveReplace = await testTool(serverProcess, 'find_replace_text', {
            findText: 'Test',
            replaceText: 'Sample',
            caseSensitive: true,
            wholeWord: false
        });

        testResults.total++;
        if (caseSensitiveReplace) testResults.passed++; else testResults.failed++;
        await delay(TEST_CONFIG.delay);

        // Phase 4: Whole Word Replace
        log('=== PHASE 4: Whole Word Replace ===', 'info');

        // Add text with partial word matches
        const textFrame4 = await testTool(serverProcess, 'create_text_frame', {
            content: 'The word cat and the word catalog should be treated differently.',
            x: 300,
            y: 200,
            width: 200,
            height: 50,
            fontSize: 12
        });

        testResults.total++;
        if (textFrame4) testResults.passed++; else testResults.failed++;
        await delay(TEST_CONFIG.delay);

        // Test whole word replace
        const wholeWordReplace = await testTool(serverProcess, 'find_replace_text', {
            findText: 'cat',
            replaceText: 'dog',
            caseSensitive: false,
            wholeWord: true
        });

        testResults.total++;
        if (wholeWordReplace) testResults.passed++; else testResults.failed++;
        await delay(TEST_CONFIG.delay);

        // Phase 5: Edge Cases
        log('=== PHASE 5: Edge Cases ===', 'info');

        // Test with empty find text (should handle gracefully)
        const emptyFindReplace = await testTool(serverProcess, 'find_replace_text', {
            findText: '',
            replaceText: 'replacement',
            caseSensitive: false,
            wholeWord: false
        });

        testResults.total++;
        // This might fail gracefully, so we count it as a test regardless of outcome
        if (emptyFindReplace) testResults.passed++; else testResults.failed++;
        await delay(TEST_CONFIG.delay);

        // Test with special characters
        const specialCharReplace = await testTool(serverProcess, 'find_replace_text', {
            findText: 'word',
            replaceText: 'wörd',
            caseSensitive: false,
            wholeWord: false
        });

        testResults.total++;
        if (specialCharReplace) testResults.passed++; else testResults.failed++;
        await delay(TEST_CONFIG.delay);

        // Phase 6: No Match Test
        log('=== PHASE 6: No Match Test ===', 'info');

        // Test find and replace with no matches
        const noMatchReplace = await testTool(serverProcess, 'find_replace_text', {
            findText: 'nonexistentword',
            replaceText: 'replacement',
            caseSensitive: false,
            wholeWord: false
        });

        testResults.total++;
        if (noMatchReplace) testResults.passed++; else testResults.failed++;
        await delay(TEST_CONFIG.delay);

        // Phase 7: Cleanup
        log('=== PHASE 7: Cleanup ===', 'info');

        const documentClosed = await testTool(serverProcess, 'close_document');
        testResults.total++;
        if (documentClosed) testResults.passed++; else testResults.failed++;
        await delay(TEST_CONFIG.delay);

    } catch (error) {
        log(`Test execution error: ${error.message}`, 'error');
        testResults.errors.push(error.message);
    } finally {
        // Cleanup
        if (serverProcess) {
            serverProcess.kill();
            await delay(1000);
        }
    }

    // Results
    log('\n=== TEST RESULTS ===', 'info');
    log(`Total Tests: ${testResults.total}`, 'info');
    log(`Passed: ${testResults.passed}`, 'success');
    log(`Failed: ${testResults.failed}`, testResults.failed > 0 ? 'error' : 'success');
    log(`Success Rate: ${((testResults.passed / testResults.total) * 100).toFixed(1)}%`, 'info');

    if (testResults.errors.length > 0) {
        log('\n=== ERRORS ===', 'error');
        testResults.errors.forEach((error, index) => {
            log(`${index + 1}. ${error}`, 'error');
        });
    }

    process.exit(testResults.failed > 0 ? 1 : 0);
}

// Run the test
testFindReplaceText().catch(error => {
    log(`Test failed: ${error.message}`, 'error');
    process.exit(1);
});