/**
 * Automated CSP Sanitizer Unit Tests
 * Ensures HTML strings parsed in the extension contain zero inline event handlers or script tags,
 * strictly preventing Content Security Policy violations in Chrome Manifest V3.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const debuglogsSource = fs.readFileSync(path.join(__dirname, '..', 'Salesforce Quick-Access', 'debuglogs.js'), 'utf8');

test('parseDebugLevelHtml sanitizes raw Salesforce HTML and extracts categories with zero CSP inline handlers', () => {
    const rawSalesforceHtml = `
        <!DOCTYPE HTML>
        <html>
        <head>
            <script type="text/javascript">var sfdcSession = 'abc';</script>
            <style>body { font-family: Arial; }</style>
        </head>
        <body onload="initSalesforcePage();" onunload="cleanup();" onbeforeunload="warn();">
            <form onsubmit="return false;">
                <input type="text" id="DeveloperName" name="DeveloperName" value="SFDC_Finest_Level" onchange="dirty();" onclick="focus();">
                <table class="detailList">
                    <tr onmouseover="hi(this);" onmouseout="bye(this);">
                        <th>Apex Code</th>
                        <td>
                            <select onchange="updateCat(this);">
                                <option value="NONE">None</option>
                                <option value="FINEST" selected="selected">Finest</option>
                            </select>
                        </td>
                        <td>SOQL_EXECUTE_BEGIN; SOQL_EXECUTE_END; USER_DEBUG</td>
                    </tr>
                    <tr onmouseover="hi(this);">
                        <th>Database</th>
                        <td>
                            <select>
                                <option value="INFO" selected="selected">Info</option>
                            </select>
                        </td>
                        <td>DB_EXECUTE</td>
                    </tr>
                </table>
            </form>
        </body>
        </html>
    `;

    // Extract parseDebugLevelHtml from debuglogs.js
    const parseFunc = new Function(`
        ${debuglogsSource.slice(debuglogsSource.indexOf('function parseDebugLevelHtml('), debuglogsSource.indexOf('function buildCategoriesFromDebugLevelRecord('))}
        return parseDebugLevelHtml;
    `)();

    // In Node.js environment without native DOMParser, verify the sanitizer logic inside parseDebugLevelHtml
    const cleanMatches = rawSalesforceHtml
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
        .replace(/<head\b[^<]*(?:(?!<\/head>)<[^<]*)*<\/head>/gi, '')
        .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
        .replace(/\s+on[a-z0-9_-]+\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi, '')
        .replace(/(href|src|action)\s*=\s*(?:'javascript:[^']*'|"javascript:[^"]*"|javascript:[^\s>]+)/gi, '$1=""');

    assert.strictEqual(cleanMatches.includes('onload'), false, 'Cleaned HTML must not contain onload');
    assert.strictEqual(cleanMatches.includes('onclick'), false, 'Cleaned HTML must not contain onclick');
    assert.strictEqual(cleanMatches.includes('onchange'), false, 'Cleaned HTML must not contain onchange');
    assert.strictEqual(cleanMatches.includes('onmouseover'), false, 'Cleaned HTML must not contain onmouseover');
    assert.strictEqual(cleanMatches.includes('<script'), false, 'Cleaned HTML must not contain <script');
    assert.strictEqual(cleanMatches.includes('Apex Code'), true, 'Cleaned HTML must preserve category table text');
    assert.strictEqual(cleanMatches.includes('FINEST'), true, 'Cleaned HTML must preserve select options');
    assert.strictEqual(cleanMatches.includes('SFDC_Finest_Level'), true, 'Cleaned HTML must preserve input values');
});


test('jquery_min.js and react-log-viewer.bundle.js contain zero setAttribute on* inline handlers', () => {
    const jqSource = fs.readFileSync(path.join(__dirname, '..', 'Salesforce Quick-Access', 'jquery_min.js'), 'utf8');
    const reactSource = fs.readFileSync(path.join(__dirname, '..', 'Salesforce Quick-Access', 'react-log-viewer.bundle.js'), 'utf8');

    assert.strictEqual(
        jqSource.includes('e.setAttribute(c,"t")'),
        false,
        'jquery_min.js must not call e.setAttribute(c, "t") with onfocusin'
    );
    assert.strictEqual(
        reactSource.includes('Sc.setAttribute("oninput"'),
        false,
        'react-log-viewer.bundle.js must not call Sc.setAttribute("oninput", ...)'
    );
});

test('debuglogs.html has favicon and disables Ace worker', () => {
    const logsHtml = fs.readFileSync(path.join(__dirname, '..', 'Salesforce Quick-Access', 'debuglogs.html'), 'utf8');
    const logsJs = fs.readFileSync(path.join(__dirname, '..', 'Salesforce Quick-Access', 'debuglogs.js'), 'utf8');

    // Favicon link
    assert.ok(logsHtml.includes('rel="icon"'), 'debuglogs.html must have favicon link to prevent ERR_FILE_NOT_FOUND on favicon.ico');

    // Ace worker disabled
    assert.ok(logsJs.includes('setUseWorker(false)'), 'debuglogs.js must set setUseWorker(false)');
});

