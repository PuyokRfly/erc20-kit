#!/usr/bin/env node

/**
 * Quick Demo Deployment Script for ERC20 Escrow Kit
 * Deploy your demo to free hosting platforms
 */

const fs = require('fs');
const path = require('path');

console.log('🚀 ERC20 Escrow Kit - Demo Deployment Helper\n');

// Check if demo folder exists
if (!fs.existsSync('./demo')) {
    console.error('❌ Demo folder not found. Please run this script from the project root.');
    process.exit(1);
}

console.log('📦 Demo files ready for deployment:\n');
console.log('✅ demo/index.html - Enhanced marketing demo');
console.log('✅ vercel.json - Vercel configuration');
console.log('✅ railway.json - Railway configuration');
console.log('✅ render.yaml - Render configuration\n');

console.log('🌐 DEPLOYMENT OPTIONS:\n');

console.log('1️⃣ VERCEL (Recommended - Fastest)');
console.log('   npm i -g vercel');
console.log('   vercel');
console.log('   → Get URL like: https://erc20-demo.vercel.app\n');

console.log('2️⃣ NETLIFY (Drag & Drop)');
console.log('   → Go to netlify.com');
console.log('   → Drag demo/ folder to deploy');
console.log('   → Get URL like: https://erc20-demo.netlify.app\n');

console.log('3️⃣ RAILWAY (Full-stack)');
console.log('   → Connect GitHub repo at railway.app');
console.log('   → Auto-deploy with Node.js detection');
console.log('   → Get URL like: https://erc20-demo.up.railway.app\n');

console.log('4️⃣ RENDER (Free tier)');
console.log('   → Connect GitHub repo at render.com');
console.log('   → Build: npm install');
console.log('   → Start: npm start');
console.log('   → Get URL like: https://erc20-demo.onrender.com\n');

console.log('💡 QUICK TIPS:');
console.log('• Use descriptive subdomain names (erc20-demo vs random)');
console.log('• Enable SSL (free with all platforms)');
console.log('• Add Google Analytics to track demo usage');
console.log('• Use demo URL in all marketing materials\n');

console.log('🎯 MARKETING URLS:');
console.log('• Social media: "Try live demo: [YOUR_URL]"');
console.log('• Email campaigns: "See it in action: [YOUR_URL]"');
console.log('• Gumroad description: "✅ Live demo available"');
console.log('• YouTube videos: Screen record demo walkthrough\n');

console.log('📊 SUCCESS METRICS TO TRACK:');
console.log('• Demo page views');
console.log('• Time spent on demo');
console.log('• Demo to purchase conversion rate');
console.log('• Geographic distribution\n');

console.log('🔥 Ready to deploy! Choose your platform and follow the steps above.');
console.log('Need help? Check gumroad-marketing/DEMO-DEPLOYMENT.txt for detailed instructions.\n');

console.log('🚀 Demo URL = Higher conversions! Good luck with your launch! 🎉');
