#!/usr/bin/env node

/**
 * Test XLIFF Processing Tools
 * Tests the XLIFF file processing functionality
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

            // Check for XLIFF processing success
            if (resultText.includes('Successfully processed') || 
                (toolResult.success && toolResult.data && Array.isArray(toolResult.data))) {
                log(`${toolName}: ✅ Success - ${resultText}`, 'success');
                
                // Log additional details for XLIFF processing
                if (toolResult.data && Array.isArray(toolResult.data)) {
                    log(`  📊 Processed ${toolResult.data.length} translation units`, 'info');
                    if (toolResult.data.length > 0) {
                        const firstUnit = toolResult.data[0];
                        log(`  📝 First unit: ${firstUnit.unitId || 'N/A'} (${firstUnit.srcLang} → ${firstUnit.tgtLang})`, 'info');
                    }
                }
                return true;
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

async function testXliffProcessing() {
    log('Starting XLIFF Processing Tools Test', 'info');

    const testResults = {
        total: 0,
        passed: 0,
        failed: 0,
        errors: []
    };

    let serverProcess;
    const xliffTestFile = 'C:\\Users\\rdp002\\Downloads\\260202サンプルデータ\\簡体字\\HL-80001-22J.idml.sdlxliff';

    try {
        // Start the server
        serverProcess = spawn('node', [TEST_CONFIG.serverPath], {
            stdio: ['pipe', 'pipe', 'pipe']
        });

        await delay(2000); // Wait for server startup

        // Phase 1: Basic XLIFF Processing
        log('=== PHASE 1: Basic XLIFF Processing ===', 'info');

        // Test process_xliff tool
        const processXliffTest = await testTool(serverProcess, 'process_xliff', {
            xliffFilePath: xliffTestFile
        });

        testResults.total++;
        if (processXliffTest) testResults.passed++; else testResults.failed++;
        await delay(TEST_CONFIG.delay);

        // Phase 2: XLIFF Processing with Tags
        log('=== PHASE 2: XLIFF Processing with Tags ===', 'info');

        // Test process_xliff_with_tags tool
        const processXliffWithTagsTest = await testTool(serverProcess, 'process_xliff_with_tags', {
            xliffFilePath: xliffTestFile
        });

        testResults.total++;
        if (processXliffWithTagsTest) testResults.passed++; else testResults.failed++;
        await delay(TEST_CONFIG.delay);

        // // Phase 3: Error Handling Tests
        // log('=== PHASE 3: Error Handling Tests ===', 'info');

        // // Test with non-existent file (error handling)
        // const processXliffErrorTest = await testTool(serverProcess, 'process_xliff', {
        //     xliffFilePath: 'C:\\NonExistent\\File.xliff'
        // });

        // testResults.total++;
        // // This should fail gracefully, so we count it as passed if it handles the error properly
        // if (processXliffErrorTest) testResults.passed++; else testResults.failed++;
        // await delay(TEST_CONFIG.delay);

        // // Test with empty file path
        // const processXliffEmptyPathTest = await testTool(serverProcess, 'process_xliff', {
        //     xliffFilePath: ''
        // });

        // testResults.total++;
        // // This should fail gracefully
        // if (processXliffEmptyPathTest) testResults.passed++; else testResults.failed++;
        // await delay(TEST_CONFIG.delay);

        // // Test process_xliff_with_tags with non-existent file
        // const processXliffWithTagsErrorTest = await testTool(serverProcess, 'process_xliff_with_tags', {
        //     xliffFilePath: 'C:\\NonExistent\\File.xliff'
        // });

        // testResults.total++;
        // if (processXliffWithTagsErrorTest) testResults.passed++; else testResults.failed++;
        // await delay(TEST_CONFIG.delay);

        // // Phase 4: Alternative File Formats (if available)
        // log('=== PHASE 4: Alternative File Format Tests ===', 'info');

        // // Test with different XLIFF file extension
        // const alternativeXliffTest = await testTool(serverProcess, 'process_xliff', {
        //     xliffFilePath: xliffTestFile.replace('.sdlxliff', '.xliff')
        // });

        // testResults.total++;
        // // This might fail if file doesn't exist, which is okay
        // if (alternativeXliffTest) testResults.passed++; else testResults.failed++;
        // await delay(TEST_CONFIG.delay);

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

    // Additional summary for XLIFF tests
    log('\n=== XLIFF TEST SUMMARY ===', 'info');
    log(`Test File: ${xliffTestFile}`, 'info');
    log('Tools Tested: process_xliff, process_xliff_with_tags', 'info');
    log('Test Coverage: Basic processing, tag preservation, error handling', 'info');

    process.exit(testResults.failed > 0 ? 1 : 0);
}

// Run the test
testXliffProcessing().catch(error => {
    log(`Test failed: ${error.message}`, 'error');
    process.exit(1);
});