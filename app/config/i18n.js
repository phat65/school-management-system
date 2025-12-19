// File: app/config/i18n.js
const i18n = require('i18n');
const path = require('path');

i18n.configure({

    locales: ['vi', 'en'],

    directory: path.join(__dirname, '../../locales'),

    defaultLocale: 'vi',
    

    cookie: 'lang',

    objectNotation: true,

    updateFiles: false,
    

    autoReload: true
});

module.exports = i18n;