import Papa from 'papaparse';

/**
 * StructuredSourceParser
 * Handles extraction of data from CSV files and Notion Databases.
 * Note: xlsx library was removed due to security vulnerabilities.
 * Excel files (.xlsx, .xls) should be converted to CSV before use.
 */
export class StructuredSourceParser {
    /**
     * Parses a file (CSV or text) into a structured format.
     */
    static async parseFile(file) {
        const extension = file.name.split('.').pop().toLowerCase();

        if (extension === 'csv') {
            return await this.parseCSV(file);
        }

        if (extension === 'xlsx' || extension === 'xls') {
            // Return a helpful message for Excel files
            return {
                type: 'unsupported',
                name: file.name,
                content: `--- SOURCE: ${file.name} ---\nNote: Excel files (.xlsx, .xls) are not supported for security reasons. Please export your data as CSV and upload that instead.`,
                headings: [],
                error: 'Excel files are not supported. Please convert to CSV format.'
            };
        }

        // Default to text extraction for other types
        const text = await file.text();
        return {
            type: 'text',
            name: file.name,
            content: text,
            headings: []
        };
    }

    /**
     * Uses PapaParse to extract headers and data from CSV files.
     */
    static async parseCSV(file) {
        return new Promise((resolve) => {
            Papa.parse(file, {
                header: true,
                skipEmptyLines: true,
                complete: (results) => {
                    if (!results.data || results.data.length === 0) {
                        resolve({ type: 'empty', name: file.name, content: '', headings: [] });
                        return;
                    }

                    const headings = results.meta.fields || [];
                    const dataRows = results.data;

                    // Convert to a structured string for the LLM
                    const structuredContent = dataRows.map(row => {
                        return headings.map(h => `${h}: ${row[h] || ''}`).join(', ');
                    }).join('\n');

                    resolve({
                        type: 'structured',
                        name: file.name,
                        headings: headings,
                        data: dataRows,
                        content: `--- SOURCE: ${file.name} (Column Headings: ${headings.join(', ')}) ---\n${structuredContent}`
                    });
                },
                error: (error) => {
                    // Fallback to raw text if parsing fails
                    file.text().then(text => {
                        resolve({ type: 'text', name: file.name, content: text, headings: [] });
                    });
                }
            });
        });
    }

    /**
     * Scans the current Notion page for database entries.
     * Identifies field IDs and labels.
     */
    static async extractNotionDatabase() {
        if (!window.location.hostname.includes('notion.so')) return null;

        // Notion renders its data in a way that we can scrape if we're on the page.
        // We look for collection views.
        const collectionViews = document.querySelectorAll('.notion-collection-view-select');
        if (collectionViews.length === 0) return null;

        // Heuristic: Find the table headers
        const headerCells = document.querySelectorAll('.notion-table-view-header-cell, [data-block-id] .notion-collection-header-cell');
        const headings = [];
        headerCells.forEach(cell => {
            const text = cell.innerText.trim();
            if (text) {
                // Notion often has property IDs in data attributes or we can infer them
                const propId = cell.getAttribute('data-property-id') || text.toLowerCase();
                headings.push({ label: text, id: propId });
            }
        });

        // Heuristic: Find the first few rows of data
        const rows = [];
        const itemRows = document.querySelectorAll('.notion-collection-item, .notion-table-view-row');

        itemRows.forEach(row => {
            const rowData = {};
            const cells = row.querySelectorAll('.notion-table-view-cell, .notion-collection-item > div');
            cells.forEach((cell, idx) => {
                if (headings[idx]) {
                    rowData[headings[idx].label] = cell.innerText.trim();
                }
            });
            if (Object.keys(rowData).length > 0) {
                rows.push(rowData);
            }
        });

        if (headings.length === 0) return null;

        const headingLabels = headings.map(h => h.label);
        const structuredContent = rows.map(r => {
            return Object.entries(r).map(([k, v]) => `${k}: ${v}`).join(', ');
        }).join('\n');

        return {
            type: 'notion',
            name: 'Notion Database',
            headings: headingLabels,
            data: rows,
            content: `--- SOURCE: Notion Database (Fields: ${headingLabels.join(', ')}) ---\n${structuredContent}`
        };
    }
}
