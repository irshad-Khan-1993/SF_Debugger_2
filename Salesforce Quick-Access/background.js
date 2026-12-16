function isSalesforceUrl(url) {
    if (!url) return false;
    return (
        url.indexOf('force.com') !== -1 ||
        url.indexOf('salesforce.com') !== -1 ||
        url.indexOf('salesforce-setup.com') !== -1 ||
        url.indexOf('site.com') !== -1
    );
}

function getUrlInSalesforceForm(url) {
    return url
        .replace('https://', '')
        .split('/')[0]
        .replace('lightning.force', 'my.salesforce')
        .replace('my.salesforce-setup', 'my.salesforce');
}

chrome.action.onClicked.addListener(function (tab) {
    if (!tab || !isSalesforceUrl(tab.url)) {
        if (tab && tab.id) {
            chrome.action.setBadgeBackgroundColor({ color: '#dc2626', tabId: tab.id }, () => {
                void chrome.runtime.lastError;
            });
            chrome.action.setBadgeText({ text: 'SF', tabId: tab.id }, () => {
                void chrome.runtime.lastError;
            });
            setTimeout(() => {
                chrome.action.setBadgeText({ text: '', tabId: tab.id }, () => {
                    void chrome.runtime.lastError;
                });
            }, 2500);
        }
        return;
    }

    chrome.cookies.getAll({ name: 'sid' }, function (cookies) {
        if (chrome.runtime.lastError) return;
        const sfHost = getUrlInSalesforceForm(tab.url);
        const sid = (cookies || []).find(element => element.domain && element.domain.includes(sfHost));
        const baseUrl = sid
            ? ('https://' + sid.domain.replace('lightning.force', 'my.salesforce').replace('my.salesforce-setup', 'my.salesforce'))
            : '';
        const sessionId = sid ? sid.value : '';

        const targetUrl = chrome.runtime.getURL(
            'debuglogs.html?baseUrl=' + encodeURIComponent(baseUrl) +
            '&sessionId=' + encodeURIComponent(sessionId) +
            '&targetTabId=' + tab.id +
            '&targetUrl=' + encodeURIComponent(tab.url)
        );

        chrome.windows.create({
            type: 'popup',
            url: targetUrl,
            state: 'maximized'
        }, () => {
            void chrome.runtime.lastError;
        });
    });
});
