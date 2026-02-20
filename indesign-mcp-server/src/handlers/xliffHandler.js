/**
 * XLIFF file processing handlers
 */
import { promises as fs } from 'fs';
import { DOMParser } from 'xmldom';
import path from 'path';
import { formatResponse, formatErrorResponse } from '../utils/stringUtils.js';

/**
 * XLIFF translation unit data model
 */
class XliffData {
    constructor(fileName, segNumber, unitId, percent, source, target, srcLang, tgtLang) {
        this.fileName = fileName;
        this.segNumber = segNumber;
        this.unitId = unitId;
        this.percent = percent;
        this.source = source;
        this.target = target;
        this.srcLang = srcLang;
        this.tgtLang = tgtLang;
    }

    toJSON() {
        return {
            fileName: this.fileName,
            segNumber: this.segNumber,
            unitId: this.unitId,
            percent: this.percent,
            source: this.source,
            target: this.target,
            srcLang: this.srcLang,
            tgtLang: this.tgtLang
        };
    }
}

/**
 * XLIFF file processing service
 */
class XliffProcessorService {
    /**
     * Read XLIFF file content
     * @param {string} xliffFilePath - Path to the XLIFF file
     * @returns {Promise<{fileName: string, content: string}>}
     */
    static async readXliff(xliffFilePath) {
        try {
            const stats = await fs.stat(xliffFilePath);
            if (!stats.isFile()) {
                throw new Error(`XLIFF file not found at: ${xliffFilePath}`);
            }

            const fileName = path.basename(xliffFilePath);
            const content = await fs.readFile(xliffFilePath, 'utf-8');
            
            return { fileName, content };
        } catch (error) {
            console.error(`Failed to read XLIFF file: ${error.message}`);
            throw error;
        }
    }

    /**
     * Process XLIFF content and extract translation units
     * @param {string} xliffFilePath - Path to the XLIFF file
     * @returns {Promise<XliffData[]>}
     */
    static async processXliff(xliffFilePath) {
        try {
            const { fileName, content } = await this.readXliff(xliffFilePath);
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(content, 'text/xml');

            const data = [];

            // Get file-level language attributes
            let fileSrcLang = "";
            let fileTgtLang = "";
            
            const fileNodes = xmlDoc.getElementsByTagName('file');
            if (fileNodes.length > 0) {
                const fileNode = fileNodes[0];
                fileSrcLang = (fileNode.getAttribute('source-language') || "").toLowerCase();
                fileTgtLang = (fileNode.getAttribute('target-language') || "").toLowerCase();
            }

            // Process translation units
            const transUnits = xmlDoc.getElementsByTagName('trans-unit');
            
            for (let index = 0; index < transUnits.length; index++) {
                const unit = transUnits[index];
                const unitFullId = unit.getAttribute('id');
                
                if (!unitFullId) {
                    continue;
                }

                // Extract real unit ID
                let unitId = unitFullId;
                if (unitFullId.includes('\x04')) {
                    unitId = unitFullId.split('\x04').pop();
                }

                // Get translation percentage
                let percent = -1;
                const percentValue = unit.getAttribute('percent') || 
                                  unit.getAttribute('mq:percent') ||
                                  unit.getAttributeNS('urn:oasis:names:tc:xliff:document:2.0', 'percent') ||
                                  unit.getAttributeNS('urn:oasis:names:tc:xliff:document:1.2', 'percent');
                
                if (percentValue) {
                    try {
                        percent = parseFloat(percentValue);
                    } catch (error) {
                        percent = -1;
                    }
                }

                // Get languages
                let srcLang = (unit.getAttribute('source-language') || "").toLowerCase();
                let tgtLang = (unit.getAttribute('target-language') || "").toLowerCase();
                
                if (!srcLang) {
                    srcLang = fileSrcLang;
                }
                if (!tgtLang) {
                    tgtLang = fileTgtLang;
                }

                // Get source and target text
                const sourceNodes = unit.getElementsByTagName('source');
                const targetNodes = unit.getElementsByTagName('target');
                
                const source = sourceNodes.length > 0 ? this.getTextContent(sourceNodes[0]) : "";
                const target = targetNodes.length > 0 ? this.getTextContent(targetNodes[0]) : "";

                const xliffData = new XliffData(
                    fileName,
                    index + 1,
                    unitId,
                    percent,
                    source,
                    target,
                    srcLang,
                    tgtLang
                );

                data.push(xliffData);
            }

            return data;

        } catch (error) {
            console.error(`Failed to process XLIFF file: ${error.message}`);
            throw error;
        }
    }

    /**
     * Process XLIFF content preserving internal tags
     * @param {string} xliffFilePath - Path to the XLIFF file
     * @returns {Promise<XliffData[]>}
     */
    static async processXliffWithTags(xliffFilePath) {
        try {
            const { fileName, content } = await this.readXliff(xliffFilePath);
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(content, 'text/xml');

            const data = [];

            // Get file-level language attributes
            let fileSrcLang = "";
            let fileTgtLang = "";
            
            const fileNodes = xmlDoc.getElementsByTagName('file');
            if (fileNodes.length > 0) {
                const fileNode = fileNodes[0];
                fileSrcLang = (fileNode.getAttribute('source-language') || "").toLowerCase();
                fileTgtLang = (fileNode.getAttribute('target-language') || "").toLowerCase();
            }

            // Process translation units
            const transUnits = xmlDoc.getElementsByTagName('trans-unit');
            
            for (let index = 0; index < transUnits.length; index++) {
                const unit = transUnits[index];
                const unitFullId = unit.getAttribute('id');
                
                if (!unitFullId) {
                    continue;
                }

                // Extract real unit ID
                let unitId = unitFullId;
                if (unitFullId.includes('\x04')) {
                    unitId = unitFullId.split('\x04').pop();
                }

                // Get translation percentage
                let percent = -1;
                const percentValue = unit.getAttribute('percent') || 
                                  unit.getAttribute('mq:percent') ||
                                  unit.getAttributeNS('urn:oasis:names:tc:xliff:document:2.0', 'percent') ||
                                  unit.getAttributeNS('urn:oasis:names:tc:xliff:document:1.2', 'percent');
                
                if (percentValue) {
                    try {
                        percent = parseFloat(percentValue);
                    } catch (error) {
                        percent = -1;
                    }
                }

                // Get languages
                let srcLang = (unit.getAttribute('source-language') || "").toLowerCase();
                let tgtLang = (unit.getAttribute('target-language') || "").toLowerCase();
                
                if (!srcLang) {
                    srcLang = fileSrcLang;
                }
                if (!tgtLang) {
                    tgtLang = fileTgtLang;
                }

                // Get source and target text with preserved tags
                const sourceNodes = unit.getElementsByTagName('source');
                const targetNodes = unit.getElementsByTagName('target');
                
                const source = sourceNodes.length > 0 ? this.getInnerXML(sourceNodes[0]) : "";
                const target = targetNodes.length > 0 ? this.getInnerXML(targetNodes[0]) : "";

                const xliffData = new XliffData(
                    fileName,
                    index + 1,
                    unitId,
                    percent,
                    source,
                    target,
                    srcLang,
                    tgtLang
                );

                data.push(xliffData);
            }

            return data;

        } catch (error) {
            console.error(`Failed to process XLIFF file with tags: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get text content from XML node (without tags)
     * @param {Node} node - XML node
     * @returns {string}
     */
    static getTextContent(node) {
        if (!node) return "";
        return node.textContent || "";
    }

    /**
     * Get inner XML content (with tags preserved)
     * @param {Node} node - XML node
     * @returns {string}
     */
    static getInnerXML(node) {
        if (!node) return "";
        
        let result = "";
        for (let i = 0; i < node.childNodes.length; i++) {
            const child = node.childNodes[i];
            if (child.nodeType === 1) { // Element node
                result += `<${child.nodeName}`;
                // Add attributes
                for (let j = 0; j < child.attributes.length; j++) {
                    const attr = child.attributes[j];
                    result += ` ${attr.name}="${attr.value}"`;
                }
                result += `>${this.getInnerXML(child)}</${child.nodeName}>`;
            } else if (child.nodeType === 3) { // Text node
                result += child.nodeValue;
            }
        }
        
        return result;
    }
}

export class XliffHandlers {
    /**
     * Process XLIFF file and extract translation units
     */
    static async processXliff(args) {
        const { xliffFilePath } = args;

        if (!xliffFilePath) {
            return formatErrorResponse("XLIFF file path is required", "Process XLIFF");
        }

        try {
            const data = await XliffProcessorService.processXliff(xliffFilePath);
            
            const result = {
                success: true,
                message: `Successfully processed ${data.length} translation units in file ${path.basename(xliffFilePath)}`,
                data: data.map(item => item.toJSON())
            };

            return formatResponse(JSON.stringify(result, null, 2), "Process XLIFF");

        } catch (error) {
            console.error(`Failed to process XLIFF: ${error.message}`);
            return formatErrorResponse(`Error processing XLIFF: ${error.message}`, "Process XLIFF");
        }
    }

    /**
     * Process XLIFF content preserving internal tags for AI translation
     */
    static async processXliffWithTags(args) {
        const { xliffFilePath } = args;

        if (!xliffFilePath) {
            return formatErrorResponse("XLIFF file path is required", "Process XLIFF With Tags");
        }

        try {
            const data = await XliffProcessorService.processXliffWithTags(xliffFilePath);
            
            const result = {
                success: true,
                message: `Successfully processed ${data.length} translation units with tags in file ${path.basename(xliffFilePath)}`,
                data: data.map(item => item.toJSON())
            };

            return formatResponse(JSON.stringify(result, null, 2), "Process XLIFF With Tags");

        } catch (error) {
            console.error(`Failed to process XLIFF with tags: ${error.message}`);
            return formatErrorResponse(`Error processing XLIFF with tags: ${error.message}`, "Process XLIFF With Tags");
        }
    }

    /**
     * Reflect XLIFF translations into InDesign document
     */
    static async reflectXliffIntoInDesign(args) {
        const { xliffFilePath, idmlPath } = args;

        if (!xliffFilePath || !idmlPath) {
            return formatErrorResponse("Both XLIFF file path and IDML path are required", "Reflect XLIFF Into InDesign");
        }

        try {
            // Import handlers dynamically to avoid circular dependencies
            const { DocumentHandlers } = await import('./documentHandlers.js');
            const { TextHandlers } = await import('./textHandlers.js');

            // Step 1: Process XLIFF to extract translation units
            const xliffData = await XliffProcessorService.processXliff(xliffFilePath);
            
            if (!xliffData || xliffData.length === 0) {
                return formatErrorResponse("No translation units found in XLIFF file", "Reflect XLIFF Into InDesign");
            }

            // Step 2: Open IDML document
            const openResult = await DocumentHandlers.openDocument({ filePath: idmlPath });
            
            // Check if document opening was successful
            let openSuccess = false;
            try {
                const openResultParsed = JSON.parse(openResult.result || '{}');
                openSuccess = openResultParsed.success !== false && !openResult.result.includes('Error');
            } catch (e) {
                // If not JSON, check for success indicators in plain text
                openSuccess = openResult.result && !openResult.result.includes('Error');
            }

            if (!openSuccess) {
                return formatErrorResponse(`Failed to open IDML document: ${openResult.result}`, "Reflect XLIFF Into InDesign");
            }

            // Step 3: Replace source text with target text for each translation unit
            let replacedCount = 0;
            let skippedCount = 0;
            const results = [];

            for (const unit of xliffData) {
                // Skip if no target text or target is same as source
                if (!unit.target || unit.target.trim() === '' || unit.target === unit.source) {
                    skippedCount++;
                    results.push({
                        unitId: unit.unitId,
                        source: unit.source,
                        target: unit.target,
                        status: 'skipped',
                        reason: !unit.target ? 'no_target' : 'same_as_source'
                    });
                    continue;
                }

                try {
                    // Perform find and replace
                    const replaceResult = await TextHandlers.findReplaceText({
                        findText: unit.source,
                        replaceText: unit.target,
                        caseSensitive: false,
                        wholeWord: false
                    });

                    // Check if replacement was successful
                    let replaceSuccess = false;
                    let itemsChanged = 0;
                    
                    try {
                        const replaceResultParsed = JSON.parse(replaceResult.result || '{}');
                        replaceSuccess = replaceResultParsed.success !== false;
                        
                        // Try to extract number of items changed
                        if (replaceResult.result.includes('Items changed:')) {
                            const match = replaceResult.result.match(/Items changed:\s*(\d+)/);
                            if (match) {
                                itemsChanged = parseInt(match[1], 10);
                            }
                        }
                    } catch (e) {
                        // If not JSON, check for success indicators in plain text
                        replaceSuccess = replaceResult.result && 
                                       replaceResult.result.includes('completed') && 
                                       !replaceResult.result.includes('Error');
                        
                        if (replaceResult.result.includes('Items changed:')) {
                            const match = replaceResult.result.match(/Items changed:\s*(\d+)/);
                            if (match) {
                                itemsChanged = parseInt(match[1], 10);
                            }
                        }
                    }

                    if (replaceSuccess && itemsChanged > 0) {
                        replacedCount++;
                        results.push({
                            unitId: unit.unitId,
                            source: unit.source,
                            target: unit.target,
                            status: 'replaced',
                            itemsChanged: itemsChanged
                        });
                    } else {
                        results.push({
                            unitId: unit.unitId,
                            source: unit.source,
                            target: unit.target,
                            status: 'not_found',
                            reason: 'source_text_not_found'
                        });
                    }

                } catch (replaceError) {
                    results.push({
                        unitId: unit.unitId,
                        source: unit.source,
                        target: unit.target,
                        status: 'error',
                        error: replaceError.message
                    });
                }
            }

            const finalResult = {
                success: true,
                message: `XLIFF reflection completed. ${replacedCount} translations applied, ${skippedCount} skipped out of ${xliffData.length} total units`,
                summary: {
                    totalUnits: xliffData.length,
                    replaced: replacedCount,
                    skipped: skippedCount,
                    notFound: results.filter(r => r.status === 'not_found').length,
                    errors: results.filter(r => r.status === 'error').length
                },
                details: results,
                xliffFile: path.basename(xliffFilePath),
                idmlFile: path.basename(idmlPath)
            };

            return formatResponse(JSON.stringify(finalResult, null, 2), "Reflect XLIFF Into InDesign");

        } catch (error) {
            return formatErrorResponse(`Error reflecting XLIFF into InDesign: ${error.message}`, "Reflect XLIFF Into InDesign");
        }
    }
}