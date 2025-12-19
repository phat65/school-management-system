const express = require('express');
const router = express.Router();


router.get('/:locale', (req, res) => {
    const locale = req.params.locale;
    const supportedLocales = ['vi', 'en']; 


    if (supportedLocales.includes(locale)) {

        res.cookie('lang', locale, { maxAge: 30 * 24 * 60 * 60 * 1000, httpOnly: true });
    }


    const referer = req.get('Referer') || '/';
    res.redirect(referer);
});

module.exports = router;