// Turns a statistics report written in markdown into a styled HTML page,
// saved next to it (same name, .html). Print that page to PDF.
//
// Usage: npm run report -- reports/statistics-overview-2026-12-04.md

import fs from 'fs';

const inputPath = process.argv[2];
if (!inputPath || !inputPath.endsWith('.md') || !fs.existsSync(inputPath)) {
    console.error('Usage: npm run report -- reports/<report>.md');
    process.exit(1);
}
const outputPath = inputPath.replace(/\.md$/, '.html');
const pdfPath = inputPath.replace(/\.md$/, '.pdf');

// Read the markdown file
const markdown = fs.readFileSync(inputPath, 'utf-8');

// Convert markdown to HTML with CSS styling
const htmlContent = `
<!DOCTYPE html>
<html lang="cs">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Statistický přehled objednávek</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            background: #fff;
            padding: 40px;
            max-width: 1200px;
            margin: 0 auto;
        }

        h1 {
            color: #e74c3c;
            font-size: 2.5em;
            margin-bottom: 10px;
            border-bottom: 4px solid #e74c3c;
            padding-bottom: 15px;
        }

        h2 {
            color: #3498db;
            font-size: 1.8em;
            margin-top: 40px;
            margin-bottom: 20px;
            border-left: 5px solid #3498db;
            padding-left: 15px;
        }

        h3 {
            color: #2c3e50;
            font-size: 1.3em;
            margin-top: 25px;
            margin-bottom: 15px;
        }

        p {
            margin-bottom: 10px;
        }

        strong {
            color: #2c3e50;
        }

        table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }

        th {
            background: #3498db;
            color: white;
            padding: 12px;
            text-align: left;
            font-weight: 600;
        }

        td {
            padding: 10px 12px;
            border-bottom: 1px solid #e0e0e0;
        }

        tr:nth-child(even) {
            background: #f8f9fa;
        }

        tr:hover {
            background: #e8f4f8;
        }

        .overview {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            border-radius: 10px;
            margin: 30px 0;
            box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        }

        .overview h2 {
            color: white;
            border-left: 5px solid white;
            margin-top: 0;
        }

        .overview table {
            background: white;
            border-radius: 8px;
            overflow: hidden;
        }

        .overview td {
            color: #333;
        }

        .section {
            background: #f8f9fa;
            padding: 25px;
            margin: 25px 0;
            border-radius: 8px;
            border-left: 5px solid #3498db;
        }

        .positive {
            background: #d4edda;
            padding: 20px;
            border-radius: 8px;
            border-left: 5px solid #28a745;
            margin: 15px 0;
        }

        .warning {
            background: #fff3cd;
            padding: 20px;
            border-radius: 8px;
            border-left: 5px solid #ffc107;
            margin: 15px 0;
        }

        .recommendation {
            background: #e7f3ff;
            padding: 20px;
            border-radius: 8px;
            border-left: 5px solid #2196f3;
            margin: 15px 0;
        }

        ul {
            margin: 10px 0 10px 30px;
        }

        li {
            margin: 8px 0;
        }

        hr {
            border: none;
            border-top: 2px solid #e0e0e0;
            margin: 30px 0;
        }

        .highlight {
            background: #fff59d;
            padding: 2px 6px;
            border-radius: 3px;
        }

        .date {
            color: #666;
            font-size: 0.9em;
        }

        @media print {
            body {
                padding: 20px;
            }

            .section {
                page-break-inside: avoid;
            }
        }
    </style>
</head>
<body>
${convertMarkdownToHTML(markdown)}
</body>
</html>
`;

function convertMarkdownToHTML(md) {
    let html = md;

    // Headers
    html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');

    // Bold
    html = html.replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>');

    // Horizontal rules
    html = html.replace(/^---$/gim, '<hr>');

    // Tables
    html = html.replace(/\n\|(.*)\|\n\|([-|\s]+)\|\n((?:\|.*\|\n)*)/g, (match, header, separator, rows) => {
        const headerCells = header.split('|').filter(Boolean).map(cell => `<th>${cell.trim()}</th>`).join('');
        const rowsHtml = rows.trim().split('\n').map(row => {
            const cells = row.split('|').filter(Boolean).map(cell => `<td>${cell.trim()}</td>`).join('');
            return `<tr>${cells}</tr>`;
        }).join('\n');
        return `<table><thead><tr>${headerCells}</tr></thead><tbody>${rowsHtml}</tbody></table>`;
    });

    // Lists
    html = html.replace(/^\d+\.\s(.+)$/gim, '<li>$1</li>');
    html = html.replace(/^(?:✅|⚠️)\s(.+)$/gim, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

    // Paragraphs
    html = html.replace(/^(?!<[hult]|<\/|<hr|<table)(.+)$/gim, '<p>$1</p>');

    // Add classes
    html = html.replace(/<h2>📊 Celkový přehled<\/h2>/g, '<div class="overview"><h2>📊 Celkový přehled</h2>');
    html = html.replace(/<h2>💰 Prodeje podle položek<\/h2>/g, '</div><div class="section"><h2>💰 Prodeje podle položek</h2>');
    html = html.replace(/<h2>📈 Nejvýkonnější hodiny<\/h2>/g, '</div><div class="section"><h2>📈 Nejvýkonnější hodiny</h2>');
    html = html.replace(/<h2>🎯 Klíčová zjištění<\/h2>/g, '</div><div class="section"><h2>🎯 Klíčová zjištění</h2>');
    html = html.replace(/<h3>Pozitiva<\/h3>/g, '</div><div class="positive"><h3>Pozitiva</h3>');
    html = html.replace(/<h3>Oblast pro zlepšení<\/h3>/g, '</div><div class="warning"><h3>Oblast pro zlepšení</h3>');
    html = html.replace(/<h3>Doporučení<\/h3>/g, '</div><div class="recommendation"><h3>Doporučení</h3>');

    return html + '</div>';
}

// Write HTML file
fs.writeFileSync(outputPath, htmlContent);

console.log(`✓ HTML file created: ${outputPath}`);
console.log('');
console.log('To convert to PDF, you can:');
console.log('1. Open the HTML file in a browser and use Print to PDF');
console.log(`2. Or run: npx playwright pdf ${outputPath} ${pdfPath}`);
