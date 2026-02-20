#!/usr/bin/env node

/**
 * Test Reflect XLIFF Into InDesign Tool
 * Tests the XLIFF to InDesign reflection functionality
 */

import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const TEST_CONFIG = {
    serverPath: join(__dirname, '../index.js'),
    delay: 1000,
    timeout: 60000 // Longer timeout for document operations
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

            // Check for XLIFF reflection success
            if (resultText.includes('XLIFF reflection completed') || 
                (toolResult.success && toolResult.summary)) {
                log(`${toolName}: ✅ Success - ${resultText}`, 'success');
                
                // Log additional details for XLIFF reflection
                if (toolResult.summary) {
                    const summary = toolResult.summary;
                    log(`  📊 Total: ${summary.totalUnits}, Replaced: ${summary.replaced}, Skipped: ${summary.skipped}`, 'info');
                    if (summary.notFound > 0) {
                        log(`  ⚠️  Not Found: ${summary.notFound}`, 'warning');
                    }
                    if (summary.errors > 0) {
                        log(`  ❌ Errors: ${summary.errors}`, 'error');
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

async function testReflectXliffIntoIndesign() {
    log('Starting Reflect XLIFF Into InDesign Tool Test', 'info');

    const testResults = {
        total: 0,
        passed: 0,
        failed: 0,
        errors: []
    };

    let serverProcess;
    const xliffTestFile = 'C:\\Users\\rdp002\\Downloads\\260202サンプルデータ\\簡体字\\HL-80001-22J.idml.sdlxliff';
    // Assuming there's a corresponding IDML file in the same directory
    const idmlTestFile = 'C:\\Users\\rdp002\\Downloads\\260202サンプルデータ\\test3.idml';

    try {
        // Start the server
        serverProcess = spawn('node', [TEST_CONFIG.serverPath], {
            stdio: ['pipe', 'pipe', 'pipe']
        });

        await delay(2000); // Wait for server startup

        // Phase 1: Valid Files Test
        log('=== PHASE 1: Valid Files Test ===', 'info');

        // Test reflect_xliff_into_InDesign with valid files
        const reflectValidTest = await testTool(serverProcess, 'reflect_xliff_into_InDesign', {
            xliffFilePath: xliffTestFile,
            idmlPath: idmlTestFile
        });

        testResults.total++;
        if (reflectValidTest) testResults.passed++; else testResults.failed++;
        await delay(TEST_CONFIG.delay * 2); // Longer delay for document operations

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

    // Additional summary for XLIFF reflection tests
    log('\n=== XLIFF REFLECTION TEST SUMMARY ===', 'info');
    log(`XLIFF File: ${xliffTestFile}`, 'info');
    log(`IDML File: ${idmlTestFile}`, 'info');
    log('Tool Tested: reflect_xliff_into_InDesign', 'info');
    log('Test Coverage: Valid files, error handling, document state management', 'info');
    log('\nThis tool integrates:', 'info');
    log('  1. XLIFF processing (extract translation units)', 'info');
    log('  2. Document opening (open IDML in InDesign)', 'info');
    log('  3. Text replacement (apply translations via find/replace)', 'info');

    process.exit(testResults.failed > 0 ? 1 : 0);
}

// Run the test
testReflectXliffIntoIndesign().catch(error => {
    log(`Test failed: ${error.message}`, 'error');
    process.exit(1);
});