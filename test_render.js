const ejs = require('ejs');
const path = require('path');
const fs = require('fs');

async function testRender() {
    try {
        const viewPath = path.join(__dirname, 'views', 'adminDashboard.ejs');
        const data = {
            userCount: 0,
            giftCount: 0,
            luckyDrawCount: 0,
            voucherCount: 0,
            instantRewardCount: 0,
            activeUsers: 0,
            contactCount: 0,
            heroCount: 0,
            admin: { username: 'test', profilePic: '' },
            locals: { admin: { username: 'test', profilePic: '' } }
        };
        
        // Mock partials path
        const options = {
            filename: viewPath,
            root: path.join(__dirname, 'views')
        };
        
        const html = await ejs.renderFile(viewPath, data, options);
        console.log("Render Success!");
        // console.log(html);
    } catch (err) {
        console.error("Render Error:", err.message);
        console.error(err.stack);
    }
}

testRender();
