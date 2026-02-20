/**
 * XLIFF processing tool definitions for InDesign MCP Server
 */

export const xliffToolDefinitions = [
    {
        name: "process_xliff",
        description: "Process XLIFF file and extract translation units without preserving inline tags",
        inputSchema: {
            type: "object",
            properties: {
                xliffFilePath: {
                    type: "string",
                    description: "Path to the XLIFF file to process"
                }
            },
            required: ["xliffFilePath"],
            additionalProperties: false
        }
    },
    {
        name: "process_xliff_with_tags",
        description: "Process XLIFF file and extract translation units while preserving inline tags for AI-assisted translation",
        inputSchema: {
            type: "object",
            properties: {
                xliffFilePath: {
                    type: "string",
                    description: "Path to the XLIFF file to process with preserved inline tags"
                }
            },
            required: ["xliffFilePath"],
            additionalProperties: false
        }
    },
    {
        name: "reflect_xliff_into_InDesign",
        description: "Apply XLIFF translations to an InDesign document by opening the IDML file, extracting translation units, and replacing source text with target text",
        inputSchema: {
            type: "object",
            properties: {
                xliffFilePath: {
                    type: "string",
                    description: "Path to the XLIFF file containing translations"
                },
                idmlPath: {
                    type: "string",
                    description: "Path to the IDML document to apply translations to"
                }
            },
            required: ["xliffFilePath", "idmlPath"],
            additionalProperties: false
        }
    }
];